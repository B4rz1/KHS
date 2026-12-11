import CONTENT from './content.json';
import { type LanguageCode } from './languages.js';
import { localizeDigits } from './format.js';

/**
 * Translations for data (names, hospitals, medicines, record entries) taken
 * from the reference designs. Keys are the English text. Values are
 * [Sorani, Kurmanji, Arabic]. Written by Claude: needs native-speaker review.
 *
 * Long term, translated names belong in the database (see docs). This lets the
 * demo data and anything not yet translated in the database switch language.
 */
const DICT = CONTENT as unknown as Record<string, [string, string, string]>;
const INDEX: Record<Exclude<LanguageCode, 'en'>, number> = { ckb: 0, kmr: 1, ar: 2 };

function lookup(text: string, lang: Exclude<LanguageCode, 'en'>): string | undefined {
  return DICT[text]?.[INDEX[lang]];
}

/** Translate a piece of content. Unknown text is returned unchanged. */
export function translateContent(text: string | null | undefined, lang: LanguageCode): string {
  if (text == null) return '';
  if (lang === 'en') return text;
  const direct = lookup(text, lang);
  if (direct) return localizeDigits(direct, lang);
  if (text.includes(' · ')) return text.split(' · ').map((p) => translateContent(p, lang)).join(' · ');
  if (text.includes(', ')) {
    const parts = text.split(', ');
    if (parts.every((p) => lookup(p, lang))) {
      const comma = lang === 'kmr' ? ', ' : '، ';
      return parts.map((p) => localizeDigits(lookup(p, lang)!, lang)).join(comma);
    }
  }
  return localizeDigits(text, lang);
}

export function hasContentTranslation(text: string): boolean {
  return text in DICT;
}
