import i18next from 'i18next';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { initReactI18next, useTranslation } from 'react-i18next';
import { Platform } from 'react-native';
import {
  DEFAULT_LANGUAGE, formatDate, formatDateTimeLong, formatIQD, formatTime, isLanguage, isRTL, localizeDigits, resources,
  translateContent, type LanguageCode,
} from '@khs/i18n';
import { loadScriptFonts, preloadAllScriptFonts } from './fonts';
import { KEYS, prefs } from './storage';

void i18next.use(initReactI18next).init({
  resources,
  lng: DEFAULT_LANGUAGE,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnNull: false,
});

interface LangValue {
  lang: LanguageCode;
  rtl: boolean;
  /** True once the person has chosen a language (welcome flow done). */
  chosen: boolean;
  ready: boolean;
  setLang(l: LanguageCode): Promise<void>;
  /** Translate data (hospital names, medicines, record entries). */
  tc(text: string | null | undefined): string;
  /** Localise digits in any string. */
  d(text: string | number): string;
  date(iso: string): string;
  time(iso: string): string;
  dateTime(iso: string): string;
  iqd(n: number): string;
}

const Ctx = createContext<LangValue | null>(null);

function applyDocument(lang: LanguageCode) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  document.documentElement.dir = isRTL(lang) ? 'rtl' : 'ltr';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const envDefault = process.env.EXPO_PUBLIC_DEFAULT_LANGUAGE;
  const [lang, setLangState] = useState<LanguageCode>(isLanguage(envDefault) ? envDefault : DEFAULT_LANGUAGE);
  const [chosen, setChosen] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const saved = await prefs.get(KEYS.language);
      if (isLanguage(saved)) {
        await loadScriptFonts(saved);
        setLangState(saved);
        setChosen(true);
        await i18next.changeLanguage(saved);
        applyDocument(saved);
      } else await loadScriptFonts(isLanguage(envDefault) ? envDefault : DEFAULT_LANGUAGE);
      setReady(true);
      preloadAllScriptFonts();
    })();
  }, []);

  const setLang = useCallback(async (l: LanguageCode) => {
    await loadScriptFonts(l);
    await i18next.changeLanguage(l);
    await prefs.set(KEYS.language, l);
    applyDocument(l);
    setLangState(l);
    setChosen(true);
  }, []);

  const value = useMemo<LangValue>(
    () => ({
      lang,
      rtl: isRTL(lang),
      chosen,
      ready,
      setLang,
      tc: (text) => translateContent(text, lang),
      d: (text) => localizeDigits(String(text), lang),
      date: (iso) => formatDate(iso, lang),
      time: (iso) => formatTime(iso, lang),
      dateTime: (iso) => formatDateTimeLong(iso, lang),
      iqd: (n) => formatIQD(n, lang),
    }),
    [lang, chosen, ready, setLang],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang(): LangValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLang outside LanguageProvider');
  return v;
}

/** UI text in the chosen language. Digits are localised too. */
export function useT() {
  const { t } = useTranslation();
  const { lang } = useLang();
  return useCallback((key: string, opts: Record<string, unknown> = {}) => localizeDigits(String(t(key, opts)), lang), [t, lang]);
}
