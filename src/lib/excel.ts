import * as XLSX from 'xlsx';
import { SchoolRecord, TeacherRecord } from '../types';
import { makeId, normalizeMobile, normalizeUdise, toEngDigits, toInt } from './digits';
import { SCHOOL_HEADERS, TEACHER_HEADERS } from './workspace';

function sanitizeExcelCell(val: string | number | boolean | null | undefined): string | number {
  if (val === null || val === undefined) return '';
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (typeof val === 'boolean') return val ? 'होय' : 'नाही';
  return toEngDigits(String(val));
}

function shouldKeepAsText(val: string, colHeader: string): boolean {
  const hdr = colHeader.toLowerCase();
  if (
    hdr.includes('udise') ||
    hdr.includes('यु-डायस') ||
    hdr.includes('मोबाईल') ||
    hdr.includes('mobile') ||
    hdr.includes('phone') ||
    hdr.includes('दिनांक') ||
    hdr.includes('वेळ')
  ) {
    return true;
  }
  const trimmed = val.trim();
  if (/^0\d+$/.test(trimmed)) return true;
  if (/^\d{9,}$/.test(trimmed)) return true;
  return false;
}

export function exportAutoFitXlsx(
  filename: string,
  sheetName: string,
  rawRows: (string | number | boolean | null | undefined)[][]
): void {
  const cleanRows = rawRows.map((row, rIdx) =>
    row.map((cell, cIdx) => {
      const sanitized = sanitizeExcelCell(cell);
      if (rIdx === 0) return String(sanitized);
      if (typeof sanitized === 'string') {
        const hdr = String(rawRows[0]?.[cIdx] ?? '');
        if (!shouldKeepAsText(sanitized, hdr) && /^-?\d+(\.\d+)?$/.test(sanitized.trim())) {
          const num = Number(sanitized.trim());
          if (Number.isFinite(num) && sanitized.trim().length <= 8) {
            return num;
          }
        }
      }
      return sanitized;
    })
  );

  const ws = XLSX.utils.aoa_to_sheet(cleanRows);

  // Preserve UDISE, Mobile, and leading-zero IDs strictly as text cells (no scientific notation)
  const range = XLSX.utils.decode_range(ws['!ref'] || 'A1');
  const colWidths: number[] = new Array(range.e.c + 1).fill(10);

  for (let R = range.s.r; R <= range.e.r; R++) {
    for (let C = range.s.c; C <= range.e.c; C++) {
      const addr = XLSX.utils.encode_cell({ r: R, c: C });
      const cell = ws[addr];
      if (!cell) continue;
      const textVal = toEngDigits(String(cell.v ?? ''));
      if (R > 0 && typeof cell.v === 'string') {
        cell.t = 's';
        cell.z = '@';
        cell.v = textVal;
      }
      const hasDevanagari = /[\u0900-\u097F]/.test(textVal);
      const effectiveLen = hasDevanagari ? Math.ceil(textVal.length * 1.28) : textVal.length;
      if (effectiveLen > colWidths[C]) {
        colWidths[C] = effectiveLen;
      }
    }
  }

  ws['!cols'] = colWidths.map((w) => ({
    wch: Math.min(54, Math.max(11, w + 4)),
  }));
  ws['!rows'] = cleanRows.map((_, i) => ({ hpt: i === 0 ? 24 : 20 }));

  const safeSheetName = (sheetName || 'Sheet1').replace(/[\\/?*[\]:]/g, '').slice(0, 31) || 'Sheet1';
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, safeSheetName);
  const outName = filename.toLowerCase().endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  XLSX.writeFile(wb, outName);
}

export function downloadSchoolsExcelTemplate(includeSample: boolean): void {
  const rows: (string | number)[][] = [SCHOOL_HEADERS];
  if (includeSample) {
    rows.push([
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
    ]);
    rows.push([
      2,
      'माजलगाव',
      'उमरी बु.',
      '27270602401',
      'National English School Umri',
      'इंग्लिश स्कूल',
      '1 ते 8',
      'सौ. सुनीता देशमुख',
      '9822000002',
      'nesumri@example.com',
      8,
      110,
      95,
    ]);
  }
  exportAutoFitXlsx(
    includeSample ? 'Master_Schools_Sample.xlsx' : 'Master_Schools_Blank_Template.xlsx',
    'Master_Schools',
    rows
  );
}

export function exportSchoolsListExcel(schools: SchoolRecord[]): void {
  const rows: (string | number)[][] = [
    SCHOOL_HEADERS,
    ...schools.map((s, idx) => [
      idx + 1,
      s.taluka || '',
      s.cluster || '',
      toEngDigits(s.udise || ''),
      toEngDigits(s.schoolNameEn || ''),
      s.schoolType || '',
      toEngDigits(s.classesRange || ''),
      s.hmName || '',
      toEngDigits(s.mobile || ''),
      s.email || '',
      Number(s.teacherCount || 0),
      Number(s.boys || 0),
      Number(s.girls || 0),
    ]),
  ];
  exportAutoFitXlsx('SmartCRC_Master_Schools.xlsx', 'Master_Schools', rows);
}

export function downloadTeachersExcelTemplate(includeSample: boolean): void {
  const rows: (string | number)[][] = [TEACHER_HEADERS];
  if (includeSample) {
    rows.push([
      1,
      'माजलगाव',
      'सावरगाव',
      '27270608501',
      'Z.P. Primary School Sawargaon',
      'श्री. अनंत शिंदे',
      'सहशिक्षक',
      '9822000011',
      'anant.shinde@example.com',
    ]);
  }
  exportAutoFitXlsx(
    includeSample ? 'Master_Teachers_Sample.xlsx' : 'Master_Teachers_Blank_Template.xlsx',
    'Master_Teachers',
    rows
  );
}

export function exportTeachersListExcel(teachers: TeacherRecord[]): void {
  const rows: (string | number)[][] = [
    TEACHER_HEADERS,
    ...teachers.map((t, idx) => [
      idx + 1,
      t.taluka || '',
      t.cluster || '',
      toEngDigits(t.udise || ''),
      toEngDigits(t.schoolName || ''),
      t.teacherName || '',
      t.designation || '',
      toEngDigits(t.mobile || ''),
      t.email || '',
    ]),
  ];
  exportAutoFitXlsx('SmartCRC_Master_Teachers.xlsx', 'Master_Teachers', rows);
}

function getField(row: Record<string, unknown>, candidates: string[], fallbackIndex?: string): string {
  const keys = Object.keys(row);
  for (const cand of candidates) {
    const exact = keys.find((k) => k.trim().toLowerCase() === cand.toLowerCase());
    if (exact && row[exact] !== undefined) return String(row[exact]).trim();
    const partial = keys.find((k) => k.trim().toLowerCase().includes(cand.toLowerCase()));
    if (partial && row[partial] !== undefined) return String(row[partial]).trim();
  }
  if (fallbackIndex && row[fallbackIndex] !== undefined) {
    return String(row[fallbackIndex]).trim();
  }
  return '';
}

export async function parseSchoolsFile(file: File): Promise<SchoolRecord[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  const sheet = wb.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  const parsed: SchoolRecord[] = [];
  rawRows.forEach((row, idx) => {
    const udise = normalizeUdise(getField(row, ['udise', 'यु-डायस', 'युडायस', 'कोड']));
    const schoolNameEn = getField(row, [
      'शाळेचे संपूर्ण नाव',
      'school_name',
      'school name',
      'शाळेचे नाव',
      'school',
    ]);
    if (!udise && !schoolNameEn) return;
    parsed.push({
      id: makeId('sch'),
      srNo: toInt(getField(row, ['अ.क्र', 'sr', 'no']), idx + 1),
      taluka: getField(row, ['तालुका', 'taluka', 'block']),
      cluster: getField(row, ['केंद्र', 'cluster', 'crc']),
      udise,
      schoolNameEn: toEngDigits(schoolNameEn),
      schoolType: getField(row, ['प्रकार', 'type', 'category']) || 'जिल्हा परिषद शाळा',
      classesRange: toEngDigits(getField(row, ['वर्ग', 'class', 'std'])) || '1 ते 5',
      hmName: getField(row, ['मुख्याध्यापक', 'hm', 'headmaster', 'principal']),
      mobile: normalizeMobile(getField(row, ['मोबाईल', 'mobile', 'phone', 'whatsapp'])),
      email: getField(row, ['email', 'ईमेल', 'mail']),
      teacherCount: toInt(getField(row, ['शिक्षक', 'teacher']), 0),
      boys: toInt(getField(row, ['मुले', 'boys']), 0),
      girls: toInt(getField(row, ['मुली', 'girls']), 0),
    });
  });
  return parsed;
}

export async function parseTeachersFile(file: File): Promise<TeacherRecord[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  const sheet = wb.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  const parsed: TeacherRecord[] = [];
  rawRows.forEach((row, idx) => {
    const teacherName = getField(row, ['शिक्षकाचे नाव', 'teacher_name', 'teacher name', 'नाव']);
    const udise = normalizeUdise(getField(row, ['udise', 'यु-डायस', 'युडायस']));
    if (!teacherName && !udise) return;
    parsed.push({
      id: makeId('tch'),
      srNo: toInt(getField(row, ['अ.क्र', 'sr', 'no']), idx + 1),
      taluka: getField(row, ['तालुका', 'taluka', 'block']),
      cluster: getField(row, ['केंद्र', 'cluster', 'crc']),
      udise,
      schoolName: toEngDigits(getField(row, ['शाळेचे नाव', 'school_name', 'school'])),
      teacherName,
      designation: getField(row, ['पदनाम', 'designation', 'post']) || 'सहशिक्षक',
      mobile: normalizeMobile(getField(row, ['मोबाईल', 'mobile', 'phone'])),
      email: getField(row, ['email', 'ईमेल', 'mail']),
    });
  });
  return parsed;
}
