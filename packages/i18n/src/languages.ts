export type LanguageCode = 'en' | 'ckb' | 'kmr' | 'ar';

export interface Language {
  code: LanguageCode;
  /** Name written in the language itself. */
  native: string;
  /** Name in English, for staff screens and logs. */
  english: string;
  badge: string;
  dir: 'ltr' | 'rtl';
  /** BCP 47 tag used for dates and numbers. */
  locale: string;
}

export const LANGUAGES: readonly Language[] = [
  { code: 'en', native: 'English', english: 'English', badge: 'EN', dir: 'ltr', locale: 'en-GB' },
  { code: 'ckb', native: 'کوردی (سۆرانی)', english: 'Kurdish, Sorani', badge: 'کو', dir: 'rtl', locale: 'ckb-IQ' },
  { code: 'kmr', native: 'Kurdî (Kurmancî)', english: 'Kurdish, Kurmanji', badge: 'KU', dir: 'ltr', locale: 'kmr' },
  { code: 'ar', native: 'العربية', english: 'Arabic', badge: 'ع', dir: 'rtl', locale: 'ar-IQ' },
];

export const DEFAULT_LANGUAGE: LanguageCode = 'en';

export function isLanguage(v: unknown): v is LanguageCode {
  return typeof v === 'string' && LANGUAGES.some((l) => l.code === v);
}

export function isRTL(lang: LanguageCode): boolean {
  return lang === 'ckb' || lang === 'ar';
}

/** Sorani and Arabic use Eastern Arabic digits (١٥ not 15). */
export function usesEasternDigits(lang: LanguageCode): boolean {
  return lang === 'ckb' || lang === 'ar';
}
