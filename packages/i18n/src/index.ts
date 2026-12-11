import en from './locales/en.json';
import ckb from './locales/ckb.json';
import kmr from './locales/kmr.json';
import ar from './locales/ar.json';
import type { LanguageCode } from './languages.js';

export * from './languages.js';
export * from './format.js';
export * from './content.js';

export type Messages = typeof en;

/** UI messages for i18next, one namespace ("translation") per language. */
export const resources: Record<LanguageCode, { translation: Messages }> = {
  en: { translation: en },
  ckb: { translation: ckb as Messages },
  kmr: { translation: kmr as Messages },
  ar: { translation: ar as Messages },
};
