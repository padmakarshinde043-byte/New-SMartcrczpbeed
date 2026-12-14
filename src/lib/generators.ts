import {
  OfficerProfile,
  SchoolRecord,
  StudioProjectConfig,
  TeacherRecord,
} from '../types';
import { escapeHtml, toEngDigits } from './digits';

export interface GeneratedBundle {
  codeGs: string;
  indexHtml: string;
  featuresSummary: string[];
  setupSteps: { head: string; body: string }[];
}

function buildOfficerMetaLines(profile: OfficerProfile): {
  headerBadgeLines: string[];
  officerDisplay: string;
  effectiveSub: string;
} {
  const officerName = profile.officerName.trim() || 'संबंधित अधिकारी';
  const officerDisplay = profile.designation
    ? `${officerName} (${profile.designation})`
    : officerName;

  const badgeLines: string[] = [];
  if (profile.visibility.showOfficerName) {
    badgeLines.push(officerDisplay);
  }
  if (profile.visibility.showMobile && profile.whatsappMobile) {
    badgeLines.push(`WhatsApp: ${toEngDigits(profile.whatsappMobile)}`);
  }
  if (profile.visibility.showEmail && profile.email) {
    badgeLines.push(`Email: ${profile.email}`);
  }

  const locParts: string[] = [];
  if (profile.visibility.showLocation) {
    if (profile.level === 'cluster' && profile.clusterName) {
      locParts.push(`केंद्र: ${profile.clusterName}`);
    }
    if (profile.taluka) {
      locParts.push(`ता. ${profile.taluka}`);
    }
  }
  return {
    headerBadgeLines: badgeLines,
    officerDisplay,
    effectiveSub: locParts.join(' | '),
  };
}

function buildMasterSchoolRowsForScript(schools: SchoolRecord[]): (string | number)[][] {
  if (!schools.length) {
    return [
      [
        1,
        'माजलगाव',
        'सावरगाव',
        '27270608501',
        'Z.P. Primary School Sawargaon',
        'जिल्हा परिषद शाळा',
        '1 ते 5',
        'श्री. राजेश कुलकर्णी',
        '9822000001',
        'zpsawargaon@example.com',
        4,
        62,
        58,
      ],
    ];
  }
  return schools.map((s, idx) => [
    idx + 1,
    s.taluka || '',
    s.cluster || '',
    toEngDigits(s.udise || ''),
    s.schoolNameEn || '',
    s.schoolType || 'जिल्हा परिषद शाळा',
    toEngDigits(s.classesRange || '1 ते 5'),
    s.hmName || '',
    toEngDigits(s.mobile || ''),
    s.email || '',
    Number(s.teacherCount || 0),
    Number(s.boys || 0),
    Number(s.girls || 0),
  ]);
}

function buildMasterTeacherRowsForScript(teachers: TeacherRecord[]): (string | number)[][] {
  if (!teachers.length) {
    return [
      [
        1,
        'माजलगाव',
        'सावरगाव',
        '27270608501',
        'Z.P. Primary School Sawargaon',
        'श्री. अनंत शिंदे',
        'सहशिक्षक',
        '9822000011',
        'anant.shinde@example.com',
      ],
    ];
  }
  return teachers.map((t, idx) => [
    idx + 1,
    t.taluka || '',
    t.cluster || '',
    toEngDigits(t.udise || ''),
    t.schoolName || '',
    t.teacherName || '',
    t.designation || 'सहशिक्षक',
    toEngDigits(t.mobile || ''),
    t.email || '',
  ]);
}

function buildHeaderSnippet(
  cfg: StudioProjectConfig,
  profile: OfficerProfile,
  schoolCount: number,
  totalBoys: number,
  totalGirls: number
): string {
  const { headerBadgeLines, officerDisplay, effectiveSub } = buildOfficerMetaLines(profile);
  const subText = toEngDigits([cfg.sub.trim(), effectiveSub].filter(Boolean).join(' | '));
  const officerSummary = toEngDigits(headerBadgeLines.join('  |  ') || officerDisplay);
  const cleanTitle = toEngDigits(cfg.title);
  const statsStrip =
    profile.visibility.showStudentTotals
      ? `<div style="margin-top:6px;display:inline-flex;gap:12px;flex-wrap:wrap;background:rgba(255,255,255,0.12);padding:4px 10px;border-radius:5px;font-size:0.8rem;"><span>शाळा: <b>${schoolCount}</b></span><span>मुले: <b>${totalBoys}</b></span><span>मुली: <b>${totalGirls}</b></span><span>एकूण पट: <b>${totalBoys + totalGirls}</b></span></div>`
      : '';

  const logoTag = cfg.logoDataUrl
    ? `<img src="${cfg.logoDataUrl}" alt="Logo" style="width:52px;height:52px;border-radius:6px;border:1.5px solid ${cfg.theme.accent};background:#fff;object-fit:cover;flex-shrink:0;">`
    : '';

  const topPart =
    cfg.headerPosition === 'above' && profile.visibility.showOfficerName
      ? `<div style="font-size:0.82rem;color:${cfg.theme.accent};font-weight:600;margin-bottom:4px;">${escapeHtml(officerSummary)}</div>`
      : '';

  const belowPart =
    cfg.headerPosition === 'below' && (profile.visibility.showOfficerName || profile.visibility.showMobile || profile.visibility.showEmail)
      ? `<div style="font-size:0.86rem;color:${cfg.theme.accent};font-weight:600;margin-top:2px;">${escapeHtml(officerSummary)}</div>`
      : '';

  const rightPart =
    cfg.headerPosition === 'right' && (profile.visibility.showOfficerName || profile.visibility.showMobile || profile.visibility.showEmail)
      ? `<div style="background:rgba(255,255,255,0.12);padding:6px 12px;border-radius:6px;font-size:0.82rem;">${escapeHtml(officerSummary)}</div>`
      : '';

  return `<header class="no-print" style="background:${cfg.theme.hex};color:#fff;padding:16px 14px;border-bottom:3px solid ${cfg.theme.accent};"><div style="max-width:1080px;margin:auto;">${topPart}<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;"><div style="display:flex;align-items:center;gap:12px;">${logoTag}<div><h1 style="font-size:1.35rem;font-weight:700;line-height:1.3;">${escapeHtml(cleanTitle)}</h1><p style="font-size:0.88rem;opacity:0.9;margin-top:2px;">${escapeHtml(subText)}</p>${belowPart}${statsStrip}</div></div>${rightPart}</div></div></header>`;
}

function buildFooterSnippet(profile: OfficerProfile): string {
  const officerName = toEngDigits(profile.officerName.trim() || 'संबंधित अधिकारी');
  return `<footer class="no-print" style="background:#0f172a;border-top:3px solid #fbbf24;color:#cbd5e1;text-align:center;padding:12px 16px;margin-top:28px;font-size:0.8rem;"><span style="color:#94a3b8;">Powered by SmartCRC</span> &nbsp;|&nbsp; संबंधित अधिकारी: <b style="color:#facc15;">${escapeHtml(officerName)}</b></footer>`;
}

export function generateProjectBundle(
  cfg: StudioProjectConfig,
  profile: OfficerProfile,
  schools: SchoolRecord[],
  teachers: TeacherRecord[]
): GeneratedBundle {
  const totalSchools = schools.length || profile.manualTotalSchools || 0;
  const totalBoys =
    schools.reduce((sum, s) => sum + (s.boys || 0), 0) || profile.manualTotalBoys || 0;
  const totalGirls =
    schools.reduce((sum, s) => sum + (s.girls || 0), 0) || profile.manualTotalGirls || 0;

  if (cfg.mode === 'data_collection') {
    return buildMode1Bundle(cfg, profile, schools, teachers, totalSchools, totalBoys, totalGirls);
  }
  return buildMode2Bundle(cfg, profile, schools, teachers, totalSchools, totalBoys, totalGirls);
}

function buildMode1Bundle(
  cfg: StudioProjectConfig,
  profile: OfficerProfile,
  schools: SchoolRecord[],
  teachers: TeacherRecord[],
  totalSchools: number,
  totalBoys: number,
  totalGirls: number
): GeneratedBundle {
  const isMaster = cfg.dataSource === 'master_cascading';
  const includeTeacher = isMaster && cfg.includeTeacherSelector;
  const baseHeaders = isMaster
    ? ['वेळ', 'तालुका', 'केंद्र', 'UDISE कोड', 'शाळेचे नाव', 'शाळा प्रकार', 'वर्ग']
    : ['वेळ'];
  if (includeTeacher) baseHeaders.push('शिक्षकाचे नाव');
  const formulaHeaders = cfg.formulas.map((f) => f.label);
  const allHeaders = [
    ...baseHeaders,
    ...cfg.cols.map((c) => c.name),
    ...formulaHeaders,
  ];
  const fixedOffset = baseHeaders.length;
  const schoolRowsForGs = buildMasterSchoolRowsForScript(schools);
  const teacherRowsForGs = buildMasterTeacherRowsForScript(teachers);
  const schoolHdrs = [
    'अ.क्र.',
    'तालुका',
    'केंद्र',
    'UDISE कोड',
    'शाळेचे संपूर्ण नाव (English)',
    'शाळेचा प्रकार',
    'वर्ग',
    'मुख्याध्यापक नाव',
    'मोबाईल',
    'Email',
    'शिक्षक संख्या',
    'मुले पट',
    'मुली पट',
  ];
  const teacherHdrs = [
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

  const codeGs = `// SmartCRC Mode 1: Data Collection Web App & Auto-Synced Master Database
const COLS = ${JSON.stringify(cfg.cols)};
const FORMULAS = ${JSON.stringify(cfg.formulas)};
const IS_MASTER = ${isMaster};
const INCLUDE_TEACHER = ${includeTeacher};
const UPSERT_ENABLED = ${cfg.upsertEnabled};
const MASTER_SCHOOLS_SEED = ${JSON.stringify(schoolRowsForGs)};
const MASTER_TEACHERS_SEED = ${JSON.stringify(teacherRowsForGs)};

function setupDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (IS_MASTER) {
    let m = ss.getSheetByName("Master_Schools") || ss.insertSheet("Master_Schools");
    const mHdrs = ${JSON.stringify(schoolHdrs)};
    m.clearContents();
    const mData = [mHdrs].concat(MASTER_SCHOOLS_SEED);
    m.getRange(1, 1, mData.length, mHdrs.length).setValues(mData);
    m.getRange(1, 1, 1, mHdrs.length).setBackground(${JSON.stringify(cfg.theme.hex)}).setFontColor("#ffffff").setFontWeight("bold");
    m.setFrozenRows(1);

    if (INCLUDE_TEACHER) {
      let t = ss.getSheetByName("Master_Teachers") || ss.insertSheet("Master_Teachers");
      const tHdrs = ${JSON.stringify(teacherHdrs)};
      t.clearContents();
      const tData = [tHdrs].concat(MASTER_TEACHERS_SEED);
      t.getRange(1, 1, tData.length, tHdrs.length).setValues(tData);
      t.getRange(1, 1, 1, tHdrs.length).setBackground(${JSON.stringify(cfg.theme.hex)}).setFontColor("#ffffff").setFontWeight("bold");
      t.setFrozenRows(1);
    }
  }

  let r = ss.getSheetByName("Responses") || ss.insertSheet("Responses");
  const hdrs = ${JSON.stringify(allHeaders)};
  r.getRange(1, 1, 1, hdrs.length).setValues([hdrs]).setBackground(${JSON.stringify(cfg.theme.hex)}).setFontColor("#ffffff").setFontWeight("bold");
  r.setFrozenRows(1);
}

function doGet() {
  return HtmlService.createHtmlOutputFromFile("Index")
    .setTitle(${JSON.stringify(cfg.title)})
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function getInitialData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const mSh = IS_MASTER ? ss.getSheetByName("Master_Schools") : null;
  const tSh = INCLUDE_TEACHER ? ss.getSheetByName("Master_Teachers") : null;
  const rSh = ss.getSheetByName("Responses");
  return {
    schools: mSh ? mSh.getDataRange().getValues().slice(1) : [],
    teachers: tSh ? tSh.getDataRange().getValues().slice(1) : [],
    responses: rSh ? rSh.getDataRange().getValues() : [${JSON.stringify(allHeaders)}],
    cols: COLS
  };
}

function submitSchoolData(p) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const r = ss.getSheetByName("Responses") || ss.insertSheet("Responses");
  const now = Utilities.formatDate(new Date(), "Asia/Kolkata", "dd/MM/yyyy HH:mm");
  const fixedPart = IS_MASTER
    ? [now, p.taluka || "", p.cluster || "", String(p.udise || ""), p.school || "", p.schoolType || "", p.classesRange || ""]
    : [now];
  if (INCLUDE_TEACHER) fixedPart.push(p.teacherName || "");
  const rowData = fixedPart.concat(p.values || []).concat(p.formulaValues || []);

  if (UPSERT_ENABLED) {
    const vals = r.getDataRange().getValues();
    const keyColIdx = IS_MASTER ? 3 : 1;
    const keyVal = String(IS_MASTER ? p.udise : (p.values[0] || "")).trim();
    if (keyVal) {
      for (var i = 1; i < vals.length; i++) {
        if (String(vals[i][keyColIdx]).trim() === keyVal) {
          r.getRange(i + 1, 1, 1, rowData.length).setValues([rowData]);
          return { message: "माहिती यशस्वीरित्या अद्ययावत (Update) झाली!" };
        }
      }
    }
  }
  r.appendRow(rowData);
  return { message: "माहिती यशस्वीरित्या जतन झाली!" };
}`;

  const headerHtml = buildHeaderSnippet(cfg, profile, totalSchools, totalBoys, totalGirls);
  const footerHtml = buildFooterSnippet(profile);
  const officerName = profile.officerName.trim() || 'संबंधित अधिकारी';
  const showPending = isMaster && cfg.pendingTrackerEnabled;

  const indexHtml = `<!DOCTYPE html>
<html lang="mr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(toEngDigits(cfg.title))}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Mukta:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap" rel="stylesheet">
  <script src="https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js"><\/script>
  <style>
    *{box-sizing:border-box;font-family:'Noto Sans Devanagari','Mukta','Nirmala UI','Mangal',Arial,sans-serif;margin:0;padding:0}
    body{background:#f8fafc;color:#0f172a;display:flex;flex-direction:column;min-height:100vh;font-size:15px;line-height:1.5}
    .container{max-width:1080px;width:100%;margin:18px auto;padding:0 14px;flex:1}
    .nav{display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap}
    .nav button{flex:1;min-width:140px;padding:9px 12px;font-size:0.94rem;font-weight:700;border:1px solid #cbd5e1;border-radius:7px;cursor:pointer;background:#fff;color:#1e293b}
    .nav button.active{background:${cfg.theme.hex};color:#fff;border-color:${cfg.theme.hex}}
    .card{background:#fff;padding:18px;border-radius:10px;border:1px solid #e2e8f0}
    .kpi-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:14px}
    @media(max-width:720px){.kpi-grid{grid-template-columns:repeat(2,1fr)}}
    .kpi{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px}
    .kpi small{display:block;font-size:0.78rem;color:#475569;font-weight:600}
    .kpi b{font-size:1.35rem;color:#0f172a;font-variant-numeric:tabular-nums}
    .grid-2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
    @media(max-width:700px){.grid-2{grid-template-columns:1fr}}
    .fg{margin-bottom:12px}
    label{display:block;font-weight:600;margin-bottom:4px;font-size:0.9rem;color:#1e293b}
    input,select{width:100%;padding:8px 11px;border:1px solid #cbd5e1;border-radius:6px;font-size:0.94rem;background:#fff}
    input[readonly]{background:#f1f5f9;font-weight:700;color:#0f172a}
    .school-meta-strip{background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:10px 12px;margin-bottom:12px;display:none;grid-template-columns:repeat(4,1fr);gap:8px;font-size:0.84rem}
    @media(max-width:700px){.school-meta-strip{grid-template-columns:1fr 1fr}}
    .school-meta-strip div small{display:block;color:#64748b;font-size:0.74rem}
    .btn{background:#047857;color:#fff;border:none;padding:11px;width:100%;font-size:0.98rem;font-weight:700;border-radius:7px;cursor:pointer}
    .btn:disabled{opacity:0.65;cursor:wait}
    .toolbar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}
    .btn-sec{background:#1e3a8a;color:#fff;border:none;padding:7px 14px;border-radius:6px;font-size:0.86rem;font-weight:600;cursor:pointer}
    .btn-dark{background:#0f172a;color:#fff}
    .table-wrap{overflow-x:auto;width:100%}
    table{width:100%;border-collapse:collapse;margin-top:8px;font-size:0.88rem;font-variant-numeric:tabular-nums}
    th,td{border:1px solid #cbd5e1;padding:7px 9px;text-align:left;line-height:1.45;word-break:break-word}
    th{background:${cfg.theme.hex};color:#fff;font-weight:700}
    tr.tot-row{background:#f1f5f9;font-weight:700}
    .auto-box{background:#eff6ff;border:1px solid #bfdbfe;padding:10px 12px;border-radius:7px;margin-bottom:12px;font-weight:700;font-size:0.9rem;color:#1e3a8a}
    .pend-row{display:flex;justify-content:space-between;align-items:center;padding:9px 12px;border:1px solid #fecaca;background:#fef2f2;margin-bottom:7px;border-radius:7px;font-size:0.9rem;gap:10px;flex-wrap:wrap}
    .wa-btn{background:#047857;color:#fff;padding:5px 12px;border-radius:5px;text-decoration:none;font-size:0.82rem;font-weight:700}
    .toast-msg{position:fixed;bottom:18px;right:18px;background:#0f172a;color:#fff;padding:10px 16px;border-radius:7px;font-weight:600;display:none;z-index:200;border-left:4px solid #fbbf24}
    .print-only-hdr{display:none}
    @page{size:A4 portrait;margin:14mm 12mm}
    @media print{
      *{color:#000!important;background:transparent!important;box-shadow:none!important;letter-spacing:normal!important;word-spacing:normal!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      html,body{background:#fff!important;color:#000!important;font-family:'Noto Sans Devanagari','Mukta','Nirmala UI',Arial,sans-serif!important;font-size:10pt!important;line-height:1.55!important}
      h1,h2,h3,h4,th,b,strong{font-weight:700!important;line-height:1.45!important}
      .no-print,.nav,footer{display:none!important}
      .print-only-hdr{display:block!important;text-align:center;border-bottom:2px solid #000!important;padding-bottom:8px;margin-bottom:12px}
      .print-only-hdr h2{font-size:13pt!important;margin-bottom:3px}
      .print-only-hdr p{font-size:9.5pt!important}
      .card{border:none!important;padding:0!important;margin:0!important}
      .table-wrap{overflow:visible!important}
      table{width:100%!important;border-collapse:collapse!important;font-size:8.8pt!important;margin-top:6px!important}
      thead{display:table-header-group}
      tr{break-inside:avoid;page-break-inside:avoid}
      th,td{border:1px solid #000!important;padding:5px 7px!important;line-height:1.45!important;white-space:normal!important;word-break:break-word!important;color:#000!important;background:#fff!important}
      th{background:#e5e7eb!important;font-weight:700!important}
      tr.tot-row td{background:#f3f4f6!important;font-weight:700!important}
    }
  </style>
</head>
<body>
${headerHtml}
<div class="container">
  <div class="nav no-print">
    <button id="b1" class="active" onclick="showTab(1)">1. माहिती भरा (Entry Form)</button>
    <button id="b2" onclick="openReportTab()">2. जमा डेटा व सारांश</button>
    ${showPending ? '<button id="b3" onclick="showTab(3)">3. प्रलंबित शाळा (Pending)</button>' : ''}
  </div>

  <div id="p1" class="card">
    ${isMaster ? `
    <div class="grid-2">
      <div class="fg" id="talukaWrap">
        <label>तालुका निवडा *</label>
        <select id="talukaSel" onchange="onTalukaChange()"><option value="">-- तालुका निवडा --</option></select>
      </div>
      <div class="fg">
        <label>केंद्र निवडा *</label>
        <select id="clusterSel" onchange="onClusterChange()"><option value="">-- केंद्र निवडा --</option></select>
      </div>
    </div>
    <div class="grid-2">
      <div class="fg">
        <label>शाळेचे नाव निवडा *</label>
        <select id="schoolSel" onchange="onSchoolSelect()"><option value="">-- प्रथम केंद्र निवडा --</option></select>
      </div>
      <div class="fg">
        <label>UDISE कोड (11 अंकी - आपोआप भरेल)</label>
        <input type="text" id="udiseInp" readonly>
      </div>
    </div>
    <div id="schoolMetaStrip" class="school-meta-strip">
      <div><small>शाळेचा प्रकार</small><b id="metaType">-</b></div>
      <div><small>वर्ग</small><b id="metaClass">-</b></div>
      <div><small>मुख्याध्यापक</small><b id="metaHm">-</b></div>
      <div><small>एकूण मास्टर पट</small><b id="metaPat">-</b></div>
    </div>
    ${includeTeacher ? '<div class="fg"><label>शिक्षकाचे नाव निवडा *</label><select id="teacherSel"><option value="">-- प्रथम शाळा निवडा --</option></select></div>' : ''}
    ` : ''}
    <div id="dynFields" class="grid-2"></div>
    ${cfg.formulas.length ? '<div id="autoCalcBanner" class="auto-box">स्वयंचलित गणना (0-9): -</div>' : ''}
    <button class="btn" id="subBtn" onclick="saveData()">माहिती सबमिट करा</button>
  </div>

  <div id="p2" class="card" style="display:none;">
    <div id="summaryKpis" class="kpi-grid no-print"></div>
    <div class="toolbar no-print">
      <button class="btn-sec" onclick="downloadExcel()">Excel (.xlsx) डाउनलोड</button>
      <button class="btn-sec btn-dark" onclick="window.print()">PDF / A4 B&amp;W प्रिंट</button>
      <input type="text" id="searchBox" style="flex:1;min-width:220px;" placeholder="शाळेचे नाव, केंद्र किंवा UDISE (0-9) शोधा..." onkeyup="renderTable()">
    </div>
    <div class="print-only-hdr">
      <h2>${escapeHtml(toEngDigits(cfg.title))}</h2>
      <p>${escapeHtml(toEngDigits(cfg.sub))} | संबंधित अधिकारी: ${escapeHtml(toEngDigits(officerName))}</p>
    </div>
    <div class="table-wrap" id="reportArea">लोड होत आहे...</div>
    <div style="margin-top:32px;text-align:right;font-weight:700;font-size:0.92rem;">सही व शिक्का (${escapeHtml(officerName)})</div>
  </div>

  ${showPending ? '<div id="p3" class="card" style="display:none;"><h3 style="margin-bottom:10px;font-size:1.05rem;">प्रलंबित शाळा यादी व WhatsApp रिमाइंडर</h3><div id="pendingArea"></div></div>' : ''}
</div>
${footerHtml}
<div id="toastMsg" class="toast-msg"></div>
<script>
let allSchools=[], allTeachers=[], allResponses=[], cols=[];
const IS_MASTER = ${isMaster};
const INCLUDE_TEACHER = ${includeTeacher};
const FORMULAS = ${JSON.stringify(cfg.formulas)};
const WANT_TOT = ${cfg.totalRowEnabled};
const WANT_PEND = ${showPending};
const REPORT_PIN = ${JSON.stringify(cfg.reportPinEnabled ? cfg.reportPinValue : '')};
const WA_MSG = ${JSON.stringify(cfg.waReminderMsg)};
const FIXED_OFFSET = ${fixedOffset};
let reportUnlocked = !REPORT_PIN;
let selectedSchoolMeta = { schoolType:'', classesRange:'' };

function notify(m){
  const t=document.getElementById('toastMsg');
  t.innerText=m; t.style.display='block';
  setTimeout(()=>t.style.display='none', 3200);
}
function toEngDigits(s){
  return String(s==null?'':s).replace(/[०-९]/g, d=>'0123456789'['०१२३४५६७८९'.indexOf(d)]);
}
function esc(s){
  return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

window.onload = function(){
  google.script.run.withSuccessHandler(d=>{
    allSchools = d.schools || [];
    allTeachers = d.teachers || [];
    allResponses = d.responses || [];
    cols = d.cols || [];
    if(IS_MASTER){
      const talukas = [...new Set(allSchools.map(r=>String(r[1]||'').trim()).filter(Boolean))];
      const tSel = document.getElementById('talukaSel');
      if(talukas.length <= 1){
        tSel.innerHTML = (talukas.length ? '<option value="'+esc(talukas[0])+'">'+esc(talukas[0])+'</option>' : '<option value="">सर्व</option>');
        onTalukaChange();
      } else {
        talukas.forEach(t=>tSel.innerHTML += '<option value="'+esc(t)+'">'+esc(t)+'</option>');
      }
    }
    const df = document.getElementById('dynFields');
    if(df){
      cols.forEach((col,i)=>{
        let inp='';
        if(col.type==='dropdown' || col.type==='class_grade'){
          inp='<select id="f_'+i+'">'+(col.opts||[]).map(o=>'<option value="'+esc(o)+'">'+esc(o)+'</option>').join('')+'</select>';
        } else if(col.type==='yesno'){
          inp='<select id="f_'+i+'"><option value="होय">होय</option><option value="नाही">नाही</option></select>';
        } else {
          const isNum=(col.type==='number'||col.type==='mobile');
          inp='<input type="'+(isNum?'text':col.type)+'" '+(isNum?'inputmode="numeric"':'')+' id="f_'+i+'" oninput="this.value=toEngDigits(this.value);calcAuto()">';
        }
        df.innerHTML += '<div class="fg"><label>'+esc(col.name)+(col.req!==false?' *':'')+'</label>'+inp+'</div>';
      });
    }
    calcAuto(); renderSummary(); renderTable(); if(WANT_PEND) renderPending();
  }).getInitialData();
};

function onTalukaChange(){
  const t = document.getElementById('talukaSel').value;
  const cSel = document.getElementById('clusterSel');
  cSel.innerHTML = '<option value="">-- केंद्र निवडा --</option>';
  const filtered = t ? allSchools.filter(r=>String(r[1]||'').trim()===t) : allSchools;
  const clusters = [...new Set(filtered.map(r=>String(r[2]||'').trim()).filter(Boolean))];
  clusters.forEach(c=>cSel.innerHTML += '<option value="'+esc(c)+'">'+esc(c)+'</option>');
  if(clusters.length===1){ cSel.value=clusters[0]; }
  onClusterChange();
}

function onClusterChange(){
  const t = document.getElementById('talukaSel').value;
  const c = document.getElementById('clusterSel').value;
  const sSel = document.getElementById('schoolSel');
  sSel.innerHTML = '<option value="">-- शाळा निवडा --</option>';
  document.getElementById('udiseInp').value = '';
  document.getElementById('schoolMetaStrip').style.display = 'none';
  allSchools.filter(r=>(!t||String(r[1]||'').trim()===t) && (!c||String(r[2]||'').trim()===c))
    .forEach((r,idx)=>{
      sSel.innerHTML += '<option value="'+esc(r[4])+'" data-udise="'+toEngDigits(r[3])+'" data-type="'+esc(r[5]||'')+'" data-cls="'+esc(r[6]||'')+'" data-hm="'+esc(r[7]||'')+'" data-pat="'+(Number(r[11]||0)+Number(r[12]||0))+'">'+esc(r[4])+' ('+toEngDigits(r[3])+')</option>';
    });
}

function onSchoolSelect(){
  const sSel = document.getElementById('schoolSel');
  const opt = sSel.options[sSel.selectedIndex];
  const udise = opt ? (opt.getAttribute('data-udise')||'') : '';
  document.getElementById('udiseInp').value = udise;
  if(udise){
    selectedSchoolMeta = {
      schoolType: opt.getAttribute('data-type') || '',
      classesRange: opt.getAttribute('data-cls') || ''
    };
    document.getElementById('metaType').innerText = selectedSchoolMeta.schoolType || '-';
    document.getElementById('metaClass').innerText = selectedSchoolMeta.classesRange || '-';
    document.getElementById('metaHm').innerText = opt.getAttribute('data-hm') || '-';
    document.getElementById('metaPat').innerText = opt.getAttribute('data-pat') || '0';
    document.getElementById('schoolMetaStrip').style.display = 'grid';
  } else {
    document.getElementById('schoolMetaStrip').style.display = 'none';
  }
  if(INCLUDE_TEACHER){
    const tSel = document.getElementById('teacherSel');
    tSel.innerHTML = '<option value="">-- शिक्षक निवडा --</option>';
    allTeachers.filter(r=>toEngDigits(r[3])===udise).forEach(r=>{
      tSel.innerHTML += '<option value="'+esc(r[5])+'">'+esc(r[5])+' ('+esc(r[6]||'शिक्षक')+')</option>';
    });
  }
}

function getValByColName(name){
  const idx = cols.findIndex(c=>c.name===name);
  if(idx<0) return 0;
  const el = document.getElementById('f_'+idx);
  return Number(toEngDigits(el?el.value:'0')||0);
}

function calcAuto(){
  if(!FORMULAS.length) return [];
  const results=[], labels=[];
  FORMULAS.forEach(f=>{
    const a = getValByColName(f.colA);
    let res = 0;
    if(f.kind==='add') res = a + getValByColName(f.colB);
    else if(f.kind==='percent'){ const b=getValByColName(f.colB); res = b>0 ? Number(((a/b)*100).toFixed(2)) : 0; }
    else if(f.kind==='multiply') res = Number((a * Number(f.rate||0)).toFixed(2));
    results.push(res); labels.push(f.label+': '+res);
  });
  const b = document.getElementById('autoCalcBanner');
  if(b) b.innerText = labels.join('  |  ');
  return results;
}

function openReportTab(){
  if(!reportUnlocked){
    const p = prompt("अहवाल पाहण्यासाठी PIN टाका:");
    if(p!==REPORT_PIN){ notify("चुकीचा PIN!"); return; }
    reportUnlocked = true;
  }
  showTab(2);
}

function showTab(n){
  [1,2,3].forEach(i=>{
    const p=document.getElementById('p'+i), b=document.getElementById('b'+i);
    if(p) p.style.display = i===n ? 'block' : 'none';
    if(b) b.className = i===n ? 'active' : '';
  });
}

function saveData(){
  let taluka='', cluster='', school='', udise='', teacherName='';
  if(IS_MASTER){
    taluka = document.getElementById('talukaSel').value;
    cluster = document.getElementById('clusterSel').value;
    school = document.getElementById('schoolSel').value;
    udise = toEngDigits(document.getElementById('udiseInp').value);
    if(!cluster || !school || !udise){ notify("कृपया केंद्र आणि शाळा निवडा!"); return; }
    if(INCLUDE_TEACHER){
      teacherName = document.getElementById('teacherSel').value;
      if(!teacherName){ notify("कृपया शिक्षक निवडा!"); return; }
    }
  }
  const values=[];
  for(let i=0;i<cols.length;i++){
    const v = toEngDigits(document.getElementById('f_'+i).value).trim();
    if(cols[i].req!==false && !v){ notify("कृपया '"+cols[i].name+"' भरा!"); return; }
    if(cols[i].type==='mobile' && v && !/^[0-9]{10}$/.test(v)){ notify("मोबाईल नंबर अचूक 10 अंकी असावा!"); return; }
    values.push(v);
  }
  const formulaValues = calcAuto();
  const btn = document.getElementById('subBtn');
  btn.disabled = true; btn.innerText = "जतन होत आहे...";
  google.script.run.withSuccessHandler(res=>{
    notify(res.message); btn.disabled=false; btn.innerText="माहिती सबमिट करा";
    google.script.run.withSuccessHandler(d=>{
      allResponses = d.responses || [];
      renderSummary(); renderTable(); if(WANT_PEND) renderPending();
    }).getInitialData();
  }).submitSchoolData({
    taluka, cluster, school, udise,
    schoolType: selectedSchoolMeta.schoolType,
    classesRange: selectedSchoolMeta.classesRange,
    teacherName, values, formulaValues
  });
}

function renderSummary(){
  const totalSch = allSchools.length;
  const rows = allResponses.slice(1);
  const doneSet = new Set(rows.map(r=>toEngDigits(r[3])));
  const doneCount = IS_MASTER ? allSchools.filter(s=>doneSet.has(toEngDigits(s[3]))).length : rows.length;
  const pendCount = IS_MASTER ? Math.max(0, totalSch - doneCount) : 0;
  const pct = totalSch > 0 ? Math.round((doneCount / totalSch) * 100) : 100;
  document.getElementById('summaryKpis').innerHTML =
    '<div class="kpi"><small>एकूण शाळा (Master)</small><b>'+(totalSch||rows.length)+'</b></div>'+
    '<div class="kpi"><small>माहिती जमा शाळा</small><b style="color:#047857;">'+doneCount+'</b></div>'+
    '<div class="kpi"><small>प्रलंबित शाळा (Pending)</small><b style="color:#b91c1c;">'+pendCount+'</b></div>'+
    '<div class="kpi"><small>पूर्ण टक्केवारी</small><b style="color:#1e3a8a;">'+pct+'%</b></div>';
}

function renderTable(){
  if(!allResponses || allResponses.length <= 1){
    document.getElementById('reportArea').innerHTML = '<p style="padding:12px;color:#475569;">अद्याप कोणतीही नोंद जमा झालेली नाही.</p>';
    return;
  }
  const q = toEngDigits(document.getElementById('searchBox').value||'').toLowerCase();
  const hdrs = allResponses[0];
  let html = '<table><thead><tr>'+hdrs.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>';
  const totals = new Array(hdrs.length).fill(0);
  const isNumCol = new Array(hdrs.length).fill(false);
  allResponses.slice(1).forEach(r=>{
    const clean = r.map(c=>toEngDigits(c));
    if(clean.join(' ').toLowerCase().includes(q)){
      html += '<tr>'+clean.map((c,idx)=>{
        if(idx>=FIXED_OFFSET && c!=='' && !isNaN(Number(c))){
          const colMeta = cols[idx-FIXED_OFFSET];
          if(!colMeta || (colMeta.type!=='mobile' && !colMeta.name.includes('UDISE') && !colMeta.name.includes('मोबाईल'))){
            totals[idx] += Number(c); isNumCol[idx] = true;
          }
        }
        return '<td>'+esc(c)+'</td>';
      }).join('')+'</tr>';
    }
  });
  if(WANT_TOT){
    html += '<tr class="tot-row">'+hdrs.map((_,idx)=>idx===0?'<td>एकूण बेरीज</td>':(isNumCol[idx]?'<td>'+Number(totals[idx].toFixed(2))+'</td>':'<td></td>')).join('')+'</tr>';
  }
  document.getElementById('reportArea').innerHTML = html + '</tbody></table>';
}

function renderPending(){
  const done = new Set(allResponses.slice(1).map(r=>toEngDigits(r[3])));
  const pend = allSchools.filter(s=>!done.has(toEngDigits(s[3])));
  const el = document.getElementById('pendingArea');
  if(!pend.length){ el.innerHTML='<p style="color:#047857;font-weight:700;">अभिनंदन! सर्व शाळांची माहिती पूर्ण झाली आहे.</p>'; return; }
  el.innerHTML = pend.map(s=>{
    const msg = encodeURIComponent(WA_MSG + ' (' + s[4] + ' | UDISE: ' + toEngDigits(s[3]) + ')');
    const mob = toEngDigits(s[8]||'');
    return '<div class="pend-row"><div><b>'+esc(s[4])+'</b> ('+esc(s[2])+' | UDISE: '+toEngDigits(s[3])+' | HM: '+esc(s[7]||'-')+')</div>'+(mob?'<a class="wa-btn" href="https://wa.me/91'+mob+'?text='+msg+'" target="_blank">WhatsApp</a>':'<span style="font-size:0.78rem;color:#64748b;">मोबाईल नाही</span>')+'</div>';
  }).join('');
}

function exportAutoFitExcel(filenameXlsx, sheetName, rows){
  const cleanRows = (rows||[]).map((r, rIdx) => (r||[]).map((v, cIdx) => {
    const s = toEngDigits(v == null ? '' : v);
    if (rIdx === 0) return s;
    const hdr = String((rows[0] && rows[0][cIdx]) || '').toLowerCase();
    const isIdCol = hdr.includes('udise') || hdr.includes('मोबाईल') || hdr.includes('mobile') || hdr.includes('वेळ') || /^0\d+$/.test(s.trim()) || /^\d{9,}$/.test(s.trim());
    if (!isIdCol && /^-?\d+(\.\d+)?$/.test(s.trim()) && s.trim().length <= 8) {
      return Number(s.trim());
    }
    return s;
  }));
  if (typeof XLSX !== 'undefined' && XLSX && XLSX.utils) {
    const ws = XLSX.utils.aoa_to_sheet(cleanRows);
    const range = XLSX.utils.decode_range(ws['!ref'] || 'A1');
    const widths = new Array(range.e.c + 1).fill(10);
    for (let R = range.s.r; R <= range.e.r; R++) {
      for (let C = range.s.c; C <= range.e.c; C++) {
        const addr = XLSX.utils.encode_cell({ r: R, c: C });
        const cell = ws[addr];
        if (!cell) continue;
        const txt = toEngDigits(String(cell.v == null ? '' : cell.v));
        if (R > 0 && typeof cell.v === 'string') { cell.t = 's'; cell.z = '@'; cell.v = txt; }
        const hasMr = /[\u0900-\u097F]/.test(txt);
        const eff = hasMr ? Math.ceil(txt.length * 1.28) : txt.length;
        if (eff > widths[C]) widths[C] = eff;
      }
    }
    ws['!cols'] = widths.map(w => ({ wch: Math.min(54, Math.max(11, w + 4)) }));
    ws['!rows'] = cleanRows.map((_, i) => ({ hpt: i === 0 ? 24 : 20 }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, (sheetName || 'Data').slice(0, 31));
    XLSX.writeFile(wb, filenameXlsx);
    return;
  }
  const csv = cleanRows.map(r => r.map(v => '"'+toEngDigits(v).replace(/"/g,'""')+'"').join(',')).join('\\n');
  const blob = new Blob(["\\uFEFF"+csv], {type:'text/csv;charset=utf-8;'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filenameXlsx.replace(/\.xlsx$/i, '.csv'); a.click();
}

function downloadExcel(){
  exportAutoFitExcel('SmartCRC_Data.xlsx', 'Responses', allResponses);
}
<\/script>
</body>
</html>`;

  return {
    codeGs,
    indexHtml,
    featuresSummary: [
      `मोड 1 (डेटा संकलन व सारांश): ${isMaster ? 'One-Time Setup मधील Master_Schools (तालुका → केंद्र → शाळा → UDISE ऑटो-फिल)' : 'मोकळी नोंद'} समाविष्ट.`,
      `सारांश व ट्रॅकिंग: जमा विरुद्ध प्रलंबित शाळा KPI कार्ड्स, WhatsApp रिमाइंडर आणि एकूण बेरीज तक्ता.`,
      `एक्सपोर्ट मानके: Auto-Fit Excel (.xlsx), A4 Black & White PDF प्रिंट, Universal Marathi फॉन्ट आणि 0-9 इंग्रजी अंक.`,
      `अधिकृत फूटर: Powered by SmartCRC | संबंधित अधिकारी: ${toEngDigits(officerName)}`,
    ],
    setupSteps: [
      { head: 'Google Sheet उघडा', body: 'Google Drive मध्ये नवीन Google Sheet उघडा व वरच्या मेनूत Extensions → Apps Script वर क्लिक करा.' },
      { head: 'Code.gs पेस्ट करा', body: 'Code.gs मधील सर्व जुना कोड काढून वरील File 1 (Code.gs) कॉपी करून पेस्ट करा व Save (Ctrl+S) करा.' },
      { head: 'Index.html जोडा', body: 'डाव्या पॅनेलमध्ये Files (+) → HTML वर क्लिक करून Index नावाची फाईल बनवा आणि File 2 (Index.html) पेस्ट करून Save करा.' },
      { head: 'setupDatabase Run करा', body: 'वरच्या टूलबारमधून setupDatabase हे फंक्शन निवडून Run दाबा (तुमची Master_Schools यादी आपोआप शीटमध्ये तयार होईल).' },
      { head: 'Deploy → New deployment', body: 'Web app निवडा → Execute as: Me → Who has access: Anyone निवडून Deploy करा व मिळालेली लिंक शाळांना शेअर करा.' },
    ],
  };
}

function buildMode2Bundle(
  cfg: StudioProjectConfig,
  profile: OfficerProfile,
  schools: SchoolRecord[],
  teachers: TeacherRecord[],
  totalSchools: number,
  totalBoys: number,
  totalGirls: number
): GeneratedBundle {
  const schoolRowsForGs = buildMasterSchoolRowsForScript(schools);
  const teacherRowsForGs = buildMasterTeacherRowsForScript(teachers);
  const schoolHdrs = [
    'अ.क्र.',
    'तालुका',
    'केंद्र',
    'UDISE कोड',
    'शाळेचे संपूर्ण नाव (English)',
    'शाळेचा प्रकार',
    'वर्ग',
    'मुख्याध्यापक नाव',
    'मोबाईल',
    'Email',
    'शिक्षक संख्या',
    'मुले पट',
    'मुली पट',
  ];
  const teacherHdrs = [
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
  const targetTab = (cfg.sourceSheetTabName || 'Responses').trim();

  const codeGs = `// SmartCRC Mode 2: Dashboard, UDISE Single-School Drilldown & Dynamic Factor Report
const MASTER_SCHOOLS_SEED = ${JSON.stringify(schoolRowsForGs)};
const MASTER_TEACHERS_SEED = ${JSON.stringify(teacherRowsForGs)};
const TARGET_RESPONSE_TAB = ${JSON.stringify(targetTab)};

function setupDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let m = ss.getSheetByName("Master_Schools") || ss.insertSheet("Master_Schools");
  const mHdrs = ${JSON.stringify(schoolHdrs)};
  m.clearContents();
  const mData = [mHdrs].concat(MASTER_SCHOOLS_SEED);
  m.getRange(1, 1, mData.length, mHdrs.length).setValues(mData);
  m.getRange(1, 1, 1, mHdrs.length).setBackground(${JSON.stringify(cfg.theme.hex)}).setFontColor("#ffffff").setFontWeight("bold");
  m.setFrozenRows(1);

  let t = ss.getSheetByName("Master_Teachers") || ss.insertSheet("Master_Teachers");
  const tHdrs = ${JSON.stringify(teacherHdrs)};
  t.clearContents();
  const tData = [tHdrs].concat(MASTER_TEACHERS_SEED);
  t.getRange(1, 1, tData.length, tHdrs.length).setValues(tData);
  t.getRange(1, 1, 1, tHdrs.length).setBackground(${JSON.stringify(cfg.theme.hex)}).setFontColor("#ffffff").setFontWeight("bold");
  t.setFrozenRows(1);

  if (!ss.getSheetByName(TARGET_RESPONSE_TAB)) {
    const r = ss.insertSheet(TARGET_RESPONSE_TAB);
    const rHdrs = ["वेळ", "तालुका", "केंद्र", "UDISE कोड", "शाळेचे नाव", "शाळा प्रकार", "वर्ग", "मुले", "मुली", "एकूण"];
    r.getRange(1, 1, 1, rHdrs.length).setValues([rHdrs]).setBackground(${JSON.stringify(cfg.theme.hex)}).setFontColor("#ffffff").setFontWeight("bold");
    r.setFrozenRows(1);
  }
}

function doGet() {
  return HtmlService.createHtmlOutputFromFile("Index")
    .setTitle(${JSON.stringify(cfg.title)})
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function getDashboardData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const mSh = ss.getSheetByName("Master_Schools");
  const tSh = ss.getSheetByName("Master_Teachers");
  let rSh = ss.getSheetByName(TARGET_RESPONSE_TAB);
  if (!rSh) {
    rSh = ss.getSheets().find(function(s) {
      var n = s.getName();
      return n !== "Master_Schools" && n !== "Master_Teachers";
    }) || null;
  }
  return {
    schools: mSh ? mSh.getDataRange().getValues().slice(1) : MASTER_SCHOOLS_SEED,
    teachers: tSh ? tSh.getDataRange().getValues().slice(1) : MASTER_TEACHERS_SEED,
    responses: rSh ? rSh.getDataRange().getValues() : []
  };
}`;

  const headerHtml = buildHeaderSnippet(cfg, profile, totalSchools, totalBoys, totalGirls);
  const footerHtml = buildFooterSnippet(profile);
  const officerName = profile.officerName.trim() || 'संबंधित अधिकारी';

  const indexHtml = `<!DOCTYPE html>
<html lang="mr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(toEngDigits(cfg.title))}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Mukta:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap" rel="stylesheet">
  <script src="https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js"><\/script>
  <style>
    *{box-sizing:border-box;font-family:'Noto Sans Devanagari','Mukta','Nirmala UI','Mangal',Arial,sans-serif;margin:0;padding:0}
    body{background:#f8fafc;color:#0f172a;display:flex;flex-direction:column;min-height:100vh;font-size:15px;line-height:1.5}
    .container{max-width:1100px;width:100%;margin:18px auto;padding:0 14px;flex:1}
    .nav{display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap}
    .nav button{flex:1;min-width:160px;padding:9px 12px;font-size:0.92rem;font-weight:700;border:1px solid #cbd5e1;border-radius:7px;cursor:pointer;background:#fff;color:#1e293b}
    .nav button.active{background:${cfg.theme.hex};color:#fff;border-color:${cfg.theme.hex}}
    .card{background:#fff;padding:18px;border-radius:10px;border:1px solid #e2e8f0;margin-bottom:14px}
    .kpi-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:14px}
    @media(max-width:760px){.kpi-grid{grid-template-columns:repeat(2,1fr)}}
    .kpi{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:11px 13px}
    .kpi small{display:block;font-size:0.78rem;color:#475569;font-weight:600}
    .kpi b{font-size:1.38rem;color:#0f172a;font-variant-numeric:tabular-nums}
    .grid-2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
    .grid-4{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
    @media(max-width:820px){.grid-2,.grid-4{grid-template-columns:1fr}}
    label{display:block;font-weight:600;margin-bottom:4px;font-size:0.86rem;color:#334155}
    input,select{width:100%;padding:8px 10px;border:1px solid #cbd5e1;border-radius:6px;font-size:0.92rem;background:#fff}
    .toolbar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:10px 0}
    .btn-sec{background:#1e3a8a;color:#fff;border:none;padding:7px 14px;border-radius:6px;font-size:0.86rem;font-weight:600;cursor:pointer}
    .btn-dark{background:#0f172a;color:#fff}
    .chart-box{border:1px solid #e2e8f0;border-radius:8px;padding:14px;background:#f8fafc;margin-top:10px}
    .bar-row{display:grid;grid-template-columns:180px 1fr 75px;gap:10px;align-items:center;margin-bottom:8px;font-size:0.86rem}
    @media(max-width:600px){.bar-row{grid-template-columns:1fr}}
    .bar-track{background:#e2e8f0;height:14px;border-radius:4px;overflow:hidden;display:flex}
    .bar-boys{background:#1e3a8a;height:100%}
    .bar-girls{background:#0d9488;height:100%}
    .legend-swatch{display:inline-block;width:10px;height:10px;vertical-align:middle;margin-right:3px;border:1px solid #000}
    .legend-boys{background:#1e3a8a}
    .legend-girls{background:#0d9488}
    .table-wrap{overflow-x:auto;width:100%;margin-top:8px}
    table{width:100%;border-collapse:collapse;font-size:0.86rem;font-variant-numeric:tabular-nums}
    th,td{border:1px solid #cbd5e1;padding:7px 8px;text-align:left;line-height:1.45;word-break:break-word}
    th{background:${cfg.theme.hex};color:#fff;font-weight:700}
    tr.tot-row{background:#f1f5f9;font-weight:700}
    .profile-box{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;background:#f8fafc;border:1px solid #cbd5e1;padding:12px;border-radius:8px;margin:10px 0}
    @media(max-width:700px){.profile-box{grid-template-columns:1fr}}
    .profile-box div small{display:block;font-size:0.75rem;color:#64748b}
    .print-only-hdr{display:none}
    @page{size:A4 portrait;margin:14mm 12mm}
    @media print{
      *{color:#000!important;background:transparent!important;box-shadow:none!important;letter-spacing:normal!important;word-spacing:normal!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      html,body{background:#fff!important;color:#000!important;font-family:'Noto Sans Devanagari','Mukta','Nirmala UI',Arial,sans-serif!important;font-size:10pt!important;line-height:1.55!important}
      h1,h2,h3,h4,th,b,strong{font-weight:700!important;line-height:1.45!important}
      .no-print,.nav,footer{display:none!important}
      .print-only-hdr{display:block!important;text-align:center;border-bottom:2px solid #000!important;padding-bottom:8px;margin-bottom:12px}
      .print-only-hdr h2{font-size:13pt!important;margin-bottom:3px}
      .print-only-hdr p{font-size:9.5pt!important}
      .card{border:none!important;padding:0!important;margin-bottom:10px!important}
      .kpi,.profile-box{border:1px solid #000!important;background:#fff!important}
      .chart-box{border:1px solid #000!important;background:#fff!important;padding:10px!important;break-inside:avoid}
      .bar-track{border:1px solid #000!important;background:#fff!important;height:12px!important}
      .bar-boys,.legend-boys{background:#111111!important}
      .bar-girls,.legend-girls{background:#9ca3af!important;border-left:1px solid #000!important}
      .table-wrap{overflow:visible!important}
      table{width:100%!important;border-collapse:collapse!important;font-size:8.8pt!important}
      thead{display:table-header-group}
      tr{break-inside:avoid;page-break-inside:avoid}
      th,td{border:1px solid #000!important;padding:5px 7px!important;line-height:1.45!important;white-space:normal!important;word-break:break-word!important;color:#000!important;background:#fff!important}
      th{background:#e5e7eb!important;font-weight:700!important}
      tr.tot-row td{background:#f3f4f6!important;font-weight:700!important}
    }
  </style>
</head>
<body>
${headerHtml}
<div class="container">
  <div class="nav no-print">
    <button id="t1" class="active" onclick="showTab(1)">1. सारांश डॅशबोर्ड व चार्ट</button>
    ${cfg.schoolUdiseDrilldownEnabled ? '<button id="t2" onclick="showTab(2)">2. UDISE नुसार शाळा डॅशबोर्ड</button>' : ''}
    ${cfg.factorFilterEnabled ? '<button id="t3" onclick="showTab(3)">3. फॅक्टरनुसार स्वतंत्र रिपोर्ट</button>' : ''}
  </div>

  <div class="print-only-hdr">
    <h2>${escapeHtml(toEngDigits(cfg.title))}</h2>
    <p>${escapeHtml(toEngDigits(cfg.sub))} | संबंधित अधिकारी: ${escapeHtml(toEngDigits(officerName))}</p>
  </div>

  <!-- TAB 1: OVERVIEW & GROUP-BY CHARTS -->
  <div id="p1" class="card">
    <div id="overviewKpis" class="kpi-grid"></div>
    <div class="grid-2 no-print" style="align-items:end;">
      <div>
        <label>गटवारी (Group By Factor) निवडा:</label>
        <select id="groupBySel" onchange="renderOverviewGroup()">
          <option value="schoolType">शाळा प्रकारानुसार (Z.P. / खाजगी / इंग्लिश स्कूल)</option>
          <option value="cluster">केंद्रानुसार (Cluster-wise)</option>
          <option value="taluka">तालुक्यानुसार (Taluka-wise)</option>
        </select>
      </div>
      <div class="toolbar" style="margin:0;justify-content:flex-end;">
        <button class="btn-sec" onclick="exportOverviewExcel()">Excel (.xlsx) डाउनलोड</button>
        <button class="btn-sec btn-dark" onclick="window.print()">A4 B&amp;W PDF प्रिंट</button>
      </div>
    </div>
    <div id="overviewChart" class="chart-box"></div>
    <div id="overviewTable" class="table-wrap"></div>
  </div>

  <!-- TAB 2: UDISE SINGLE SCHOOL DRILLDOWN -->
  <div id="p2" class="card" style="display:none;">
    <div class="grid-2 no-print">
      <div>
        <label>UDISE कोड किंवा शाळेचे नाव शोधा:</label>
        <input type="text" id="udiseSearchInp" placeholder="उदा. 27270608501 किंवा शाळेचे नाव..." oninput="filterUdiseDropdown()">
      </div>
      <div>
        <label>शाळा / UDISE निवडा:</label>
        <select id="udiseSelect" onchange="renderSingleSchool()"></select>
      </div>
    </div>
    <div class="toolbar no-print">
      <button class="btn-sec" onclick="exportSingleSchoolExcel()">या शाळेचा Excel (.xlsx)</button>
      <button class="btn-sec btn-dark" onclick="window.print()">या शाळेचा A4 B&amp;W प्रिंट</button>
    </div>
    <div id="singleSchoolView"></div>
  </div>

  <!-- TAB 3: DYNAMIC FACTOR FILTER REPORT -->
  <div id="p3" class="card" style="display:none;">
    <div class="grid-4 no-print">
      <div><label>तालुका</label><select id="fltTaluka" onchange="renderFactorReport()"><option value="">सर्व तालुके</option></select></div>
      <div><label>केंद्र</label><select id="fltCluster" onchange="renderFactorReport()"><option value="">सर्व केंद्रे</option></select></div>
      <div><label>शाळेचा प्रकार</label><select id="fltType" onchange="renderFactorReport()"><option value="">सर्व प्रकार</option></select></div>
      <div><label>वर्ग / इयत्ता (किंवा शब्द शोधा)</label><input type="text" id="fltClass" placeholder="उदा. 7 वी किंवा 1 ते 5" oninput="renderFactorReport()"></div>
    </div>
    <div class="toolbar no-print">
      <button class="btn-sec" onclick="exportFactorExcel()">फिल्टर केलेला रिपोर्ट Excel (.xlsx)</button>
      <button class="btn-sec btn-dark" onclick="window.print()">फिल्टर रिपोर्ट A4 B&amp;W प्रिंट</button>
    </div>
    <div id="factorKpis" class="kpi-grid"></div>
    <div id="factorTable" class="table-wrap"></div>
  </div>

  <div style="margin-top:28px;text-align:right;font-weight:700;font-size:0.9rem;">सही व शिक्का (${escapeHtml(officerName)})</div>
</div>
${footerHtml}
<script>
let schools=[], teachers=[], responses=[], groupSummaryRows=[], factorMatchedRows=[];
const DEFAULT_GROUP = ${JSON.stringify(cfg.defaultGroupByField)};

function toEngDigits(s){
  return String(s==null?'':s).replace(/[०-९]/g, d=>'0123456789'['०१२३४५६७८९'.indexOf(d)]);
}
function esc(s){
  return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function showTab(n){
  [1,2,3].forEach(i=>{
    const p=document.getElementById('p'+i), b=document.getElementById('t'+i);
    if(p) p.style.display = i===n ? 'block' : 'none';
    if(b) b.className = i===n ? 'active' : '';
  });
}

window.onload = function(){
  google.script.run.withSuccessHandler(d=>{
    schools = (d.schools||[]).map(r=>({
      sr: r[0], taluka: String(r[1]||'').trim(), cluster: String(r[2]||'').trim(),
      udise: toEngDigits(r[3]), name: String(r[4]||'').trim(), schoolType: String(r[5]||'जि.प. शाळा').trim(),
      classesRange: toEngDigits(r[6]||''), hm: String(r[7]||'').trim(), mobile: toEngDigits(r[8]||''),
      email: String(r[9]||'').trim(), teachers: Number(toEngDigits(r[10]||0))||0,
      boys: Number(toEngDigits(r[11]||0))||0, girls: Number(toEngDigits(r[12]||0))||0
    }));
    teachers = d.teachers || [];
    responses = d.responses || [];
    if(DEFAULT_GROUP.includes('केंद्र')) document.getElementById('groupBySel').value='cluster';
    else if(DEFAULT_GROUP.includes('तालुका')) document.getElementById('groupBySel').value='taluka';

    populateFilters();
    renderOverviewKpis();
    renderOverviewGroup();
    filterUdiseDropdown();
    renderFactorReport();
  }).getDashboardData();
};

function populateFilters(){
  const fill = (id, vals)=>{
    const el=document.getElementById(id);
    if(!el) return;
    [...new Set(vals.filter(Boolean))].forEach(v=>el.innerHTML+='<option value="'+esc(v)+'">'+esc(v)+'</option>');
  };
  fill('fltTaluka', schools.map(s=>s.taluka));
  fill('fltCluster', schools.map(s=>s.cluster));
  fill('fltType', schools.map(s=>s.schoolType));
}

function renderOverviewKpis(){
  const totSch = schools.length;
  const totBoys = schools.reduce((a,s)=>a+s.boys,0);
  const totGirls = schools.reduce((a,s)=>a+s.girls,0);
  const respCount = Math.max(0, (responses.length||1)-1);
  document.getElementById('overviewKpis').innerHTML =
    '<div class="kpi"><small>एकूण शाळा</small><b>'+totSch+'</b></div>'+
    '<div class="kpi"><small>मुले पटसंख्या</small><b style="color:#1e3a8a;">'+totBoys+'</b></div>'+
    '<div class="kpi"><small>मुली पटसंख्या</small><b style="color:#0d9488;">'+totGirls+'</b></div>'+
    '<div class="kpi"><small>एकूण विद्यार्थी (जमा नोंदी: '+respCount+')</small><b>'+(totBoys+totGirls)+'</b></div>';
}

function renderOverviewGroup(){
  const field = document.getElementById('groupBySel').value;
  const map = {};
  schools.forEach(s=>{
    const key = s[field] || 'इतर';
    if(!map[key]) map[key] = { key, count:0, boys:0, girls:0, teachers:0 };
    map[key].count++; map[key].boys += s.boys; map[key].girls += s.girls; map[key].teachers += s.teachers;
  });
  groupSummaryRows = Object.values(map).sort((a,b)=>(b.boys+b.girls)-(a.boys+a.girls));
  const maxTot = Math.max(1, ...groupSummaryRows.map(r=>r.boys+r.girls));

  document.getElementById('overviewChart').innerHTML =
    '<div style="font-weight:700;margin-bottom:8px;font-size:0.9rem;">तुलनात्मक विद्यार्थी पट आलेख (<span class="legend-swatch legend-boys"></span>मुले / <span class="legend-swatch legend-girls"></span>मुली)</div>'+
    groupSummaryRows.map(r=>{
      const tot = r.boys + r.girls;
      const bPct = ((r.boys / maxTot) * 100).toFixed(1);
      const gPct = ((r.girls / maxTot) * 100).toFixed(1);
      return '<div class="bar-row"><div><b>'+esc(r.key)+'</b> ('+r.count+' शाळा)</div><div class="bar-track"><div class="bar-boys" style="width:'+bPct+'%"></div><div class="bar-girls" style="width:'+gPct+'%"></div></div><div style="text-align:right;font-weight:700;">'+tot+'</div></div>';
    }).join('');

  let tbl = '<table><thead><tr><th>गट</th><th>शाळा संख्या</th><th>शिक्षक</th><th>मुले</th><th>मुली</th><th>एकूण पट</th></tr></thead><tbody>';
  let sumC=0, sumT=0, sumB=0, sumG=0;
  groupSummaryRows.forEach(r=>{
    sumC+=r.count; sumT+=r.teachers; sumB+=r.boys; sumG+=r.girls;
    tbl += '<tr><td><b>'+esc(r.key)+'</b></td><td>'+r.count+'</td><td>'+r.teachers+'</td><td>'+r.boys+'</td><td>'+r.girls+'</td><td><b>'+(r.boys+r.girls)+'</b></td></tr>';
  });
  tbl += '<tr class="tot-row"><td>एकूण बेरीज</td><td>'+sumC+'</td><td>'+sumT+'</td><td>'+sumB+'</td><td>'+sumG+'</td><td>'+(sumB+sumG)+'</td></tr></tbody></table>';
  document.getElementById('overviewTable').innerHTML = tbl;
}

function filterUdiseDropdown(){
  const q = toEngDigits(document.getElementById('udiseSearchInp').value||'').toLowerCase();
  const sel = document.getElementById('udiseSelect');
  if(!sel) return;
  const matched = schools.filter(s=> (s.udise + ' ' + s.name + ' ' + s.cluster).toLowerCase().includes(q));
  sel.innerHTML = matched.map(s=>'<option value="'+esc(s.udise)+'">'+s.udise+' — '+esc(s.name)+'</option>').join('');
  renderSingleSchool();
}

function renderSingleSchool(){
  const sel = document.getElementById('udiseSelect');
  const udise = sel ? sel.value : '';
  const sch = schools.find(s=>s.udise===udise);
  const wrap = document.getElementById('singleSchoolView');
  if(!sch){ wrap.innerHTML='<p style="color:#64748b;">शाळा उपलब्ध नाही.</p>'; return; }

  const schTeachers = teachers.filter(t=>toEngDigits(t[3])===udise);
  const hdrs = responses[0] || [];
  const udiseColIdx = hdrs.findIndex(h=>String(h).toLowerCase().includes('udise'));
  const schResp = responses.slice(1).filter(r=> (udiseColIdx>=0 ? toEngDigits(r[udiseColIdx])===udise : r.map(x=>toEngDigits(x)).includes(udise)));

  let html = '<h3 style="margin-top:6px;">'+esc(sch.name)+' (UDISE: '+sch.udise+')</h3>'+
    '<div class="profile-box">'+
    '<div><small>तालुका / केंद्र</small><b>'+esc(sch.taluka)+' / '+esc(sch.cluster)+'</b></div>'+
    '<div><small>शाळेचा प्रकार / वर्ग</small><b>'+esc(sch.schoolType)+' ('+esc(sch.classesRange)+')</b></div>'+
    '<div><small>मुख्याध्यापक / मोबाईल</small><b>'+esc(sch.hm||'-')+' ('+esc(sch.mobile||'-')+')</b></div>'+
    '<div><small>मुले पट</small><b>'+sch.boys+'</b></div>'+
    '<div><small>मुली पट</small><b>'+sch.girls+'</b></div>'+
    '<div><small>एकूण पट / शिक्षक</small><b>'+(sch.boys+sch.girls)+' / '+sch.teachers+'</b></div>'+
    '</div>';

  html += '<h4 style="margin:12px 0 6px;">शाळेतील शिक्षक यादी ('+schTeachers.length+')</h4>';
  if(schTeachers.length){
    html += '<div class="table-wrap"><table><thead><tr><th>शिक्षकाचे नाव</th><th>पदनाम</th><th>मोबाईल</th><th>Email</th></tr></thead><tbody>'+
      schTeachers.map(t=>'<tr><td>'+esc(t[5])+'</td><td>'+esc(t[6])+'</td><td>'+toEngDigits(t[7])+'</td><td>'+esc(t[8])+'</td></tr>').join('')+'</tbody></table></div>';
  } else { html += '<p style="font-size:0.86rem;color:#64748b;">या UDISE साठी स्वतंत्र शिक्षक नोंद आढळली नाही.</p>'; }

  html += '<h4 style="margin:14px 0 6px;">या शाळेने जमा केलेले अहवाल ('+schResp.length+')</h4>';
  if(schResp.length && hdrs.length){
    html += '<div class="table-wrap"><table><thead><tr>'+hdrs.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+
      schResp.map(r=>'<tr>'+r.map(c=>'<td>'+esc(toEngDigits(c))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  } else { html += '<p style="font-size:0.86rem;color:#64748b;">या शाळेचे स्वतंत्र प्रतिसाद अद्याप जमा नाहीत.</p>'; }

  wrap.innerHTML = html;
}

function renderFactorReport(){
  const ft = document.getElementById('fltTaluka')?.value || '';
  const fc = document.getElementById('fltCluster')?.value || '';
  const ftype = document.getElementById('fltType')?.value || '';
  const fcls = toEngDigits(document.getElementById('fltClass')?.value || '').toLowerCase();

  factorMatchedRows = schools.filter(s=>{
    if(ft && s.taluka!==ft) return false;
    if(fc && s.cluster!==fc) return false;
    if(ftype && s.schoolType!==ftype) return false;
    if(fcls && !(s.classesRange+' '+s.name+' '+s.schoolType).toLowerCase().includes(fcls)) return false;
    return true;
  });

  const bSum = factorMatchedRows.reduce((a,s)=>a+s.boys,0);
  const gSum = factorMatchedRows.reduce((a,s)=>a+s.girls,0);
  const tSum = factorMatchedRows.reduce((a,s)=>a+s.teachers,0);
  document.getElementById('factorKpis').innerHTML =
    '<div class="kpi"><small>निवडलेल्या निकषातील शाळा</small><b>'+factorMatchedRows.length+'</b></div>'+
    '<div class="kpi"><small>मुले स्वतंत्र संख्या</small><b style="color:#1e3a8a;">'+bSum+'</b></div>'+
    '<div class="kpi"><small>मुली स्वतंत्र संख्या</small><b style="color:#0d9488;">'+gSum+'</b></div>'+
    '<div class="kpi"><small>एकूण विद्यार्थी (शिक्षक: '+tSum+')</small><b>'+(bSum+gSum)+'</b></div>';

  let tbl = '<table><thead><tr><th>UDISE</th><th>शाळेचे नाव</th><th>तालुका</th><th>केंद्र</th><th>प्रकार</th><th>वर्ग</th><th>मुले</th><th>मुली</th><th>एकूण</th></tr></thead><tbody>';
  factorMatchedRows.forEach(s=>{
    tbl += '<tr><td>'+s.udise+'</td><td><b>'+esc(s.name)+'</b></td><td>'+esc(s.taluka)+'</td><td>'+esc(s.cluster)+'</td><td>'+esc(s.schoolType)+'</td><td>'+esc(s.classesRange)+'</td><td>'+s.boys+'</td><td>'+s.girls+'</td><td><b>'+(s.boys+s.girls)+'</b></td></tr>';
  });
  tbl += '<tr class="tot-row"><td colspan="6">एकूण बेरीज</td><td>'+bSum+'</td><td>'+gSum+'</td><td>'+(bSum+gSum)+'</td></tr></tbody></table>';
  document.getElementById('factorTable').innerHTML = tbl;
}

function exportAutoFitExcel(filenameXlsx, sheetName, rows){
  const cleanRows = (rows||[]).map((r, rIdx) => (r||[]).map((v, cIdx) => {
    const s = toEngDigits(v == null ? '' : v);
    if (rIdx === 0) return s;
    const hdr = String((rows[0] && rows[0][cIdx]) || '').toLowerCase();
    const isIdCol = hdr.includes('udise') || hdr.includes('मोबाईल') || hdr.includes('mobile') || hdr.includes('वेळ') || /^0\d+$/.test(s.trim()) || /^\d{9,}$/.test(s.trim());
    if (!isIdCol && /^-?\d+(\.\d+)?$/.test(s.trim()) && s.trim().length <= 8) {
      return Number(s.trim());
    }
    return s;
  }));
  if (typeof XLSX !== 'undefined' && XLSX && XLSX.utils) {
    const ws = XLSX.utils.aoa_to_sheet(cleanRows);
    const range = XLSX.utils.decode_range(ws['!ref'] || 'A1');
    const widths = new Array(range.e.c + 1).fill(10);
    for (let R = range.s.r; R <= range.e.r; R++) {
      for (let C = range.s.c; C <= range.e.c; C++) {
        const addr = XLSX.utils.encode_cell({ r: R, c: C });
        const cell = ws[addr];
        if (!cell) continue;
        const txt = toEngDigits(String(cell.v == null ? '' : cell.v));
        if (R > 0 && typeof cell.v === 'string') { cell.t = 's'; cell.z = '@'; cell.v = txt; }
        const hasMr = /[\u0900-\u097F]/.test(txt);
        const eff = hasMr ? Math.ceil(txt.length * 1.28) : txt.length;
        if (eff > widths[C]) widths[C] = eff;
      }
    }
    ws['!cols'] = widths.map(w => ({ wch: Math.min(54, Math.max(11, w + 4)) }));
    ws['!rows'] = cleanRows.map((_, i) => ({ hpt: i === 0 ? 24 : 20 }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, (sheetName || 'Report').slice(0, 31));
    XLSX.writeFile(wb, filenameXlsx);
    return;
  }
  const csv = cleanRows.map(r => r.map(v => '"'+toEngDigits(v).replace(/"/g,'""')+'"').join(',')).join('\\n');
  const blob = new Blob(["\\uFEFF"+csv], {type:'text/csv;charset=utf-8;'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filenameXlsx.replace(/\.xlsx$/i, '.csv'); a.click();
}
function exportOverviewExcel(){
  exportAutoFitExcel('SmartCRC_Group_Summary.xlsx', 'Group_Summary', [['गट','शाळा संख्या','शिक्षक','मुले','मुली','एकूण'], ...groupSummaryRows.map(r=>[r.key,r.count,r.teachers,r.boys,r.girls,r.boys+r.girls])]);
}
function exportSingleSchoolExcel(){
  const udise = document.getElementById('udiseSelect')?.value || '';
  const sch = schools.find(s=>s.udise===udise);
  if(!sch) return;
  exportAutoFitExcel('School_'+udise+'.xlsx', 'School_Report', [['UDISE','शाळेचे नाव','तालुका','केंद्र','प्रकार','वर्ग','मुख्याध्यापक','मोबाईल','मुले','मुली','एकूण'], [sch.udise,sch.name,sch.taluka,sch.cluster,sch.schoolType,sch.classesRange,sch.hm,sch.mobile,sch.boys,sch.girls,sch.boys+sch.girls]]);
}
function exportFactorExcel(){
  exportAutoFitExcel('SmartCRC_Filtered_Report.xlsx', 'Filtered_Report', [['UDISE','शाळेचे नाव','तालुका','केंद्र','प्रकार','वर्ग','मुले','मुली','एकूण'], ...factorMatchedRows.map(s=>[s.udise,s.name,s.taluka,s.cluster,s.schoolType,s.classesRange,s.boys,s.girls,s.boys+s.girls])]);
}
<\/script>
</body>
</html>`;

  return {
    codeGs,
    indexHtml,
    featuresSummary: [
      `मोड 2 (डॅशबोर्ड व डेटा इंटरप्रिटेशन): गटनिहाय मुले-मुली तुलनात्मक चार्ट व सारांश तक्ता.`,
      `UDISE नुसार स्वतंत्र शाळा डॅशबोर्ड: शाळेची संपूर्ण मास्टर माहिती, शाळेतील शिक्षक यादी, जमा अहवाल व स्वतंत्र Auto-Fit Excel/B&W PDF.`,
      `फॅक्टरनुसार रिपोर्ट: तालुका, केंद्र, शाळेचा प्रकार (उदा. इंग्लिश स्कूल) व वर्गानुसार फिल्टर + स्वतंत्र मुले/मुली बेरीज.`,
      `अधिकृत फूटर: Powered by SmartCRC | संबंधित अधिकारी: ${toEngDigits(officerName)}`,
    ],
    setupSteps: [
      { head: 'Google Sheet उघडा', body: 'ज्या Google Sheet मध्ये तुमचा जमा डेटा आहे (किंवा नवीन Sheet), ती उघडून Extensions → Apps Script वर जा.' },
      { head: 'Code.gs व Index.html पेस्ट करा', body: 'File 1 (Code.gs) आणि File 2 (Index.html) पेस्ट करून दोन्ही फाईल्स Save (Ctrl+S) करा.' },
      { head: 'setupDatabase Run करा', body: 'तुमच्या One-Time Setup मधील Master_Schools व Master_Teachers आपोआप शीटमध्ये आणण्यासाठी setupDatabase Run करा.' },
      { head: 'Deploy → New deployment', body: 'Web app म्हणून Deploy करा आणि अधिकारी/केंद्रस्तरावर डॅशबोर्ड लिंक वापरा.' },
    ],
  };
}
