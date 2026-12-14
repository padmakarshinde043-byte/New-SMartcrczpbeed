import {
  OfficerProfile,
  SavedDraft,
  SchoolRecord,
  TeacherRecord,
} from '../types';
import { makeId, normalizeMobile, normalizeUdise, toInt } from './digits';

export const MASTER_SPREADSHEET_TITLE = 'SmartCRC_Master_Database';

export class WorkspaceAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WorkspaceAuthError';
  }
}

async function googleApiFetch<T>(url: string, accessToken: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  if (res.status === 401) {
    throw new WorkspaceAuthError('Google Drive सत्र कालबाह्य झाले आहे. कृपया पुन्हा Google Drive जोडा.');
  }

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google API Error (${res.status}): ${errText.slice(0, 240)}`);
  }

  if (res.status === 204) {
    return {} as T;
  }
  return (await res.json()) as T;
}

export const SCHOOL_HEADERS = [
  'अ.क्र.',
  'तालुका',
  'केंद्र',
  'UDISE कोड',
  'शाळेचे संपूर्ण नाव (English)',
  'शाळेचा प्रकार',
  'वर्ग (कितीपासून ते कितीपर्यंत)',
  'मुख्याध्यापक नाव',
  'मोबाईल',
  'Email',
  'शिक्षक संख्या',
  'मुले पट',
  'मुली पट',
];

export const TEACHER_HEADERS = [
  'अ.क्र.',
  'तालुका',
  'केंद्र',
  'UDISE कोड',
  'शाळेचे नाव',
  'शिक्षकाचे नाव',
  'पदनाम',
  'मोबाईल नंबर',
  'Email ID',
];

export const PROFILE_HEADERS = [
  'level',
  'taluka',
  'clusterName',
  'officerName',
  'designation',
  'whatsappMobile',
  'email',
  'manualTotalSchools',
  'manualTotalBoys',
  'manualTotalGirls',
  'visibilityJson',
  'updatedAt',
];

export const DRAFT_HEADERS = ['id', 'title', 'mode', 'updatedAt', 'configJson'];

export interface DriveSheetHandle {
  spreadsheetId: string;
  spreadsheetUrl: string;
  title: string;
  createdNew: boolean;
}

export async function findOrCreateMasterSpreadsheet(
  accessToken: string,
  knownSpreadsheetId?: string
): Promise<DriveSheetHandle> {
  // 1. Check known ID if present
  if (knownSpreadsheetId) {
    try {
      const file = await googleApiFetch<{
        id: string;
        name: string;
        trashed?: boolean;
        webViewLink?: string;
      }>(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
          knownSpreadsheetId
        )}?fields=id,name,trashed,webViewLink`,
        accessToken
      );
      if (file.id && !file.trashed) {
        await ensureRequiredTabs(accessToken, file.id);
        return {
          spreadsheetId: file.id,
          spreadsheetUrl:
            file.webViewLink || `https://docs.google.com/spreadsheets/d/${file.id}/edit`,
          title: file.name || MASTER_SPREADSHEET_TITLE,
          createdNew: false,
        };
      }
    } catch (err) {
      if (err instanceof WorkspaceAuthError) throw err;
      // File may have been deleted or created under another account; search Drive by name
    }
  }

  // 2. Search for existing SmartCRC_Master_Database created by this app
  const query = encodeURIComponent(
    `name='${MASTER_SPREADSHEET_TITLE}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`
  );
  const search = await googleApiFetch<{
    files?: { id: string; name: string; webViewLink?: string }[];
  }>(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,webViewLink)&pageSize=5`,
    accessToken
  );

  if (search.files && search.files.length > 0) {
    const existing = search.files[0];
    await ensureRequiredTabs(accessToken, existing.id);
    return {
      spreadsheetId: existing.id,
      spreadsheetUrl:
        existing.webViewLink || `https://docs.google.com/spreadsheets/d/${existing.id}/edit`,
      title: existing.name || MASTER_SPREADSHEET_TITLE,
      createdNew: false,
    };
  }

  // 3. Create new spreadsheet with all 4 structured tabs
  const created = await googleApiFetch<{
    spreadsheetId: string;
    spreadsheetUrl: string;
  }>('https://sheets.googleapis.com/v4/spreadsheets', accessToken, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title: MASTER_SPREADSHEET_TITLE, locale: 'en_IN' },
      sheets: [
        { properties: { title: 'Officer_Profile', gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: 'Master_Schools', gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: 'Master_Teachers', gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: 'Saved_Drafts', gridProperties: { frozenRowCount: 1 } } },
      ],
    }),
  });

  // Seed headers on all 4 tabs
  await googleApiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${created.spreadsheetId}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: [
          { range: 'Officer_Profile!A1:L1', values: [PROFILE_HEADERS] },
          { range: 'Master_Schools!A1:M1', values: [SCHOOL_HEADERS] },
          { range: 'Master_Teachers!A1:I1', values: [TEACHER_HEADERS] },
          { range: 'Saved_Drafts!A1:E1', values: [DRAFT_HEADERS] },
        ],
      }),
    }
  );

  return {
    spreadsheetId: created.spreadsheetId,
    spreadsheetUrl:
      created.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${created.spreadsheetId}/edit`,
    title: MASTER_SPREADSHEET_TITLE,
    createdNew: true,
  };
}

async function ensureRequiredTabs(accessToken: string, spreadsheetId: string): Promise<void> {
  const meta = await googleApiFetch<{
    sheets?: { properties?: { title?: string; sheetId?: number } }[];
  }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=sheets.properties(title,sheetId)`,
    accessToken
  );

  const existingTitles = new Set(
    (meta.sheets || []).map((s) => s.properties?.title || '').filter(Boolean)
  );
  const required: { title: string; headers: string[] }[] = [
    { title: 'Officer_Profile', headers: PROFILE_HEADERS },
    { title: 'Master_Schools', headers: SCHOOL_HEADERS },
    { title: 'Master_Teachers', headers: TEACHER_HEADERS },
    { title: 'Saved_Drafts', headers: DRAFT_HEADERS },
  ];

  const missing = required.filter((r) => !existingTitles.has(r.title));
  if (missing.length > 0) {
    await googleApiFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        spreadsheetId
      )}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: missing.map((m) => ({
            addSheet: {
              properties: {
                title: m.title,
                gridProperties: { frozenRowCount: 1 },
              },
            },
          })),
        }),
      }
    );

    await googleApiFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        spreadsheetId
      )}/values:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          valueInputOption: 'USER_ENTERED',
          data: missing.map((m) => ({
            range: `${m.title}!A1`,
            values: [m.headers],
          })),
        }),
      }
    );
  }
}

export interface SheetDatabasePayload {
  profile: OfficerProfile | null;
  schools: SchoolRecord[];
  teachers: TeacherRecord[];
  drafts: SavedDraft[];
}

export async function loadDatabaseFromGoogleSheet(
  accessToken: string,
  spreadsheetId: string
): Promise<SheetDatabasePayload> {
  const ranges = [
    'Officer_Profile!A1:L5',
    'Master_Schools!A1:M5000',
    'Master_Teachers!A1:I5000',
    'Saved_Drafts!A1:E500',
  ]
    .map((r) => `ranges=${encodeURIComponent(r)}`)
    .join('&');

  const res = await googleApiFetch<{
    valueRanges?: { range?: string; values?: string[][] }[];
  }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values:batchGet?${ranges}`,
    accessToken
  );

  const vr = res.valueRanges || [];
  const profileRows = vr[0]?.values || [];
  const schoolRows = vr[1]?.values || [];
  const teacherRows = vr[2]?.values || [];
  const draftRows = vr[3]?.values || [];

  let profile: OfficerProfile | null = null;
  if (profileRows.length >= 2) {
    const r = profileRows[1];
    let vis = {
      showOfficerName: true,
      showMobile: false,
      showEmail: false,
      showLocation: true,
      showStudentTotals: false,
    };
    try {
      if (r[10]) vis = { ...vis, ...JSON.parse(r[10]) };
    } catch {
      // ignore malformed JSON
    }
    profile = {
      level: r[0] === 'taluka' ? 'taluka' : 'cluster',
      taluka: r[1] || '',
      clusterName: r[2] || '',
      officerName: r[3] || '',
      designation: r[4] || 'केंद्रप्रमुख',
      whatsappMobile: normalizeMobile(r[5] || ''),
      email: r[6] || '',
      manualTotalSchools: toInt(r[7], 0),
      manualTotalBoys: toInt(r[8], 0),
      manualTotalGirls: toInt(r[9], 0),
      visibility: vis,
      updatedAt: r[11] || '',
    };
  }

  const schools: SchoolRecord[] = schoolRows
    .slice(1)
    .filter((r) => r.some((cell) => String(cell || '').trim() !== ''))
    .map((r, idx) => ({
      id: makeId('sch'),
      srNo: toInt(r[0], idx + 1),
      taluka: (r[1] || '').trim(),
      cluster: (r[2] || '').trim(),
      udise: normalizeUdise(r[3] || ''),
      schoolNameEn: (r[4] || '').trim(),
      schoolType: (r[5] || 'जिल्हा परिषद शाळा').trim(),
      classesRange: (r[6] || '1 ते 5').trim(),
      hmName: (r[7] || '').trim(),
      mobile: normalizeMobile(r[8] || ''),
      email: (r[9] || '').trim(),
      teacherCount: toInt(r[10], 0),
      boys: toInt(r[11], 0),
      girls: toInt(r[12], 0),
    }));

  const teachers: TeacherRecord[] = teacherRows
    .slice(1)
    .filter((r) => r.some((cell) => String(cell || '').trim() !== ''))
    .map((r, idx) => ({
      id: makeId('tch'),
      srNo: toInt(r[0], idx + 1),
      taluka: (r[1] || '').trim(),
      cluster: (r[2] || '').trim(),
      udise: normalizeUdise(r[3] || ''),
      schoolName: (r[4] || '').trim(),
      teacherName: (r[5] || '').trim(),
      designation: (r[6] || 'सहशिक्षक').trim(),
      mobile: normalizeMobile(r[7] || ''),
      email: (r[8] || '').trim(),
    }));

  const drafts: SavedDraft[] = [];
  draftRows.slice(1).forEach((r) => {
    try {
      if (r[4]) {
        const config = JSON.parse(r[4]);
        drafts.push({
          id: r[0] || makeId('draft'),
          title: r[1] || config.title || 'ड्राफ्ट प्रकल्प',
          mode: r[2] === 'dashboard_report' ? 'dashboard_report' : 'data_collection',
          updatedAt: r[3] || '',
          config,
        });
      }
    } catch {
      // skip invalid row
    }
  });

  return { profile, schools, teachers, drafts };
}

async function overwriteTabValues(
  accessToken: string,
  spreadsheetId: string,
  tabName: string,
  rows: (string | number)[][]
): Promise<void> {
  await googleApiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(`${tabName}!A:Z`)}:clear`,
    accessToken,
    { method: 'POST', body: '{}' }
  );

  await googleApiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(`${tabName}!A1`)}?valueInputOption=RAW`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({ values: rows }),
    }
  );
}

export async function syncAllMasterToGoogleSheet(
  accessToken: string,
  spreadsheetId: string,
  payload: {
    profile: OfficerProfile;
    schools: SchoolRecord[];
    teachers: TeacherRecord[];
    drafts: SavedDraft[];
  }
): Promise<void> {
  const { profile, schools, teachers, drafts } = payload;

  const profileRows = [
    PROFILE_HEADERS,
    [
      profile.level,
      profile.taluka,
      profile.clusterName,
      profile.officerName,
      profile.designation,
      profile.whatsappMobile,
      profile.email,
      profile.manualTotalSchools,
      profile.manualTotalBoys,
      profile.manualTotalGirls,
      JSON.stringify(profile.visibility),
      new Date().toISOString(),
    ],
  ];

  const schoolRows = [
    SCHOOL_HEADERS,
    ...schools.map((s, idx) => [
      idx + 1,
      s.taluka,
      s.cluster,
      s.udise,
      s.schoolNameEn,
      s.schoolType,
      s.classesRange,
      s.hmName,
      s.mobile,
      s.email,
      s.teacherCount,
      s.boys,
      s.girls,
    ]),
  ];

  const teacherRows = [
    TEACHER_HEADERS,
    ...teachers.map((t, idx) => [
      idx + 1,
      t.taluka,
      t.cluster,
      t.udise,
      t.schoolName,
      t.teacherName,
      t.designation,
      t.mobile,
      t.email,
    ]),
  ];

  const draftRows = [
    DRAFT_HEADERS,
    ...drafts.map((d) => [
      d.id,
      d.title,
      d.mode,
      d.updatedAt,
      JSON.stringify(d.config),
    ]),
  ];

  await Promise.all([
    overwriteTabValues(accessToken, spreadsheetId, 'Officer_Profile', profileRows),
    overwriteTabValues(accessToken, spreadsheetId, 'Master_Schools', schoolRows),
    overwriteTabValues(accessToken, spreadsheetId, 'Master_Teachers', teacherRows),
    overwriteTabValues(accessToken, spreadsheetId, 'Saved_Drafts', draftRows),
  ]);
}

export async function syncDraftsOnlyToGoogleSheet(
  accessToken: string,
  spreadsheetId: string,
  drafts: SavedDraft[]
): Promise<void> {
  const draftRows = [
    DRAFT_HEADERS,
    ...drafts.map((d) => [
      d.id,
      d.title,
      d.mode,
      d.updatedAt,
      JSON.stringify(d.config),
    ]),
  ];
  await overwriteTabValues(accessToken, spreadsheetId, 'Saved_Drafts', draftRows);
}
