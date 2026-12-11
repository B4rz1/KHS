import { type LanguageCode, usesEasternDigits } from './languages.js';

const EASTERN = '٠١٢٣٤٥٦٧٨٩';

/** Iraq time is UTC+3 all year (no daylight saving since 2008). */
export const IRAQ_UTC_OFFSET_HOURS = 3;

/** Shift an instant so UTC getters read Iraq local time. */
function toIraq(iso: string | Date): Date {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  return new Date(d.getTime() + IRAQ_UTC_OFFSET_HOURS * 3600_000);
}

/**
 * Turn Western digits into Eastern Arabic digits for Sorani and Arabic.
 * Digits glued to Latin letters (KH-100234, 5mg, B12) are left alone so IDs
 * and doses stay readable and match printed documents.
 */
export function localizeDigits(text: string, lang: LanguageCode): string {
  if (!usesEasternDigits(lang)) return text;
  const eastern = text.replace(/(?<![A-Za-z0-9-])\d+(?![A-Za-z])/g, (d: string) =>
    d.replace(/\d/g, (c) => EASTERN[Number(c)]),
  );
  // Grouped numbers (ID and phone numbers such as 1979 4832 0177 65 or +964 750 ...) must read left to right.
  // Eastern digits count as "Arabic numbers" in the Unicode bidi rules, so the spaces between groups take the
  // right-to-left direction and the groups would show in reverse order. Isolate the number and force left to right.
  // Numbers already isolated by an earlier pass are left as they are (no nesting).
  return eastern
    .split(/(\u2066\u202D[^\u202C]*\u202C\u2069)/)
    .map((part, i) => (i % 2 ? part : part.replace(/\+?[٠-٩]+(?: [٠-٩]+)+|\+[٠-٩]+/g, (m) => `\u2066\u202D${m}\u202C\u2069`)))
    .join('');
}

export function formatNumber(n: number, lang: LanguageCode): string {
  const s = n.toLocaleString('en-US');
  return localizeDigits(s, lang);
}

export function formatIQD(amount: number, lang: LanguageCode): string {
  const unit = lang === 'ckb' ? 'دینار' : lang === 'ar' ? 'دينار' : 'IQD';
  return `${formatNumber(amount, lang)} ${unit}`;
}

/** Day/month/year order, as used in Iraq. */
export function formatDate(iso: string | Date, lang: LanguageCode): string {
  const d = toIraq(iso);
  return localizeDigits(`${d.getUTCDate()}/${d.getUTCMonth() + 1}/${d.getUTCFullYear()}`, lang);
}

export function formatTime(iso: string | Date, lang: LanguageCode): string {
  const d = toIraq(iso);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return localizeDigits(`${hh}:${mm}`, lang);
}

const DAY_NAMES: Record<LanguageCode, string[]> = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  ckb: ['یەکشەممە', 'دووشەممە', 'سێشەممە', 'چوارشەممە', 'پێنجشەممە', 'هەینی', 'شەممە'],
  ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
};
const DAY_SHORT: Record<LanguageCode, string[]> = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  ckb: DAY_NAMES.ckb,
  ar: DAY_NAMES.ar,
};
const MONTHS: Record<LanguageCode, string[]> = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  ckb: ['کانوونی دووەم', 'شوبات', 'ئازار', 'نیسان', 'ئایار', 'حوزەیران', 'تەممووز', 'ئاب', 'ئەیلوول', 'تشرینی یەکەم', 'تشرینی دووەم', 'کانوونی یەکەم'],
  ar: ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'],
};

export function dayName(day: number, lang: LanguageCode, short = false): string {
  return (short ? DAY_SHORT : DAY_NAMES)[lang][day]!;
}

/** Day of week (0 = Sunday) and day of month in Iraq time. */
export function iraqDayParts(iso: string | Date): { weekday: number; day: number; month: number; year: number } {
  const d = toIraq(iso);
  return { weekday: d.getUTCDay(), day: d.getUTCDate(), month: d.getUTCMonth(), year: d.getUTCFullYear() };
}

/** "YYYY-MM-DD" of an instant in Iraq time. */
export function iraqDateKey(iso: string | Date): string {
  return toIraq(iso).toISOString().slice(0, 10);
}

export function monthName(month: number, lang: LanguageCode): string {
  return MONTHS[lang][month]!;
}

/** "Tuesday 15 December, 09:20" in the chosen language. */
export function formatDateTimeLong(iso: string | Date, lang: LanguageCode): string {
  const d = toIraq(iso);
  const sep = lang === 'ckb' || lang === 'ar' ? '، ' : ', ';
  const time = `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
  const text = `${DAY_NAMES[lang][d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[lang][d.getUTCMonth()]}${sep}${time}`;
  return localizeDigits(text, lang);
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
}
