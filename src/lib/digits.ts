const MARATHI_DIGIT_MAP: Record<string, string> = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

export function toEngDigits(val: unknown): string {
  return String(val ?? '').replace(/[०-९]/g, (d) => MARATHI_DIGIT_MAP[d] ?? d);
}

export function normalizeUdise(val: unknown): string {
  return toEngDigits(val).replace(/[^0-9]/g, '').slice(0, 11);
}

export function normalizeMobile(val: unknown): string {
  const digits = toEngDigits(val).replace(/[^0-9]/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits.slice(0, 10);
}

export function toInt(val: unknown, fallback = 0): number {
  const cleaned = toEngDigits(val).replace(/[^0-9.-]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : fallback;
}

export function escapeHtml(str: unknown): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function makeId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
