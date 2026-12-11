import * as Font from 'expo-font';
import {
  NotoKufiArabic_400Regular, NotoKufiArabic_500Medium, NotoKufiArabic_600SemiBold, NotoKufiArabic_700Bold, NotoKufiArabic_800ExtraBold,
} from '@expo-google-fonts/noto-kufi-arabic';
import { Vazirmatn_400Regular, Vazirmatn_500Medium, Vazirmatn_600SemiBold, Vazirmatn_700Bold, Vazirmatn_800ExtraBold } from '@expo-google-fonts/vazirmatn';
import type { LanguageCode } from '@khs/i18n';

/**
 * Fonts for right-to-left scripts, loaded only when that language is used.
 * Sorani Kurdish: Noto Kufi Arabic, a modern Kufi with every Kurdish letter (ڕ ڵ ێ ۆ ە ڤ) designed in.
 * Arabic: Vazirmatn.
 */
const SETS: Record<LanguageCode, Record<string, number>> = {
  en: {},
  ckb: { NotoKufiArabic_400Regular, NotoKufiArabic_500Medium, NotoKufiArabic_600SemiBold, NotoKufiArabic_700Bold, NotoKufiArabic_800ExtraBold },
  ar: { Vazirmatn_400Regular, Vazirmatn_500Medium, Vazirmatn_600SemiBold, Vazirmatn_700Bold, Vazirmatn_800ExtraBold },
};

const loading = new Map<LanguageCode, Promise<void>>();

/** Loads a language's fonts once. Never throws: text falls back to the system font if a font fails. */
export function loadScriptFonts(lang: LanguageCode): Promise<void> {
  if (!Object.keys(SETS[lang]).length) return Promise.resolve();
  let p = loading.get(lang);
  if (!p) {
    p = Font.loadAsync(SETS[lang]).catch(() => undefined);
    loading.set(lang, p);
  }
  return p;
}

/** After start-up, fetch the other languages' fonts quietly so switching language is instant. */
export function preloadAllScriptFonts() {
  setTimeout(() => { void loadScriptFonts('ckb'); void loadScriptFonts('ar'); }, 2500);
}
