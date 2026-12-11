import { breakpoints, colors, hues, radii, spacing, tileGradients, type Hue } from '@khs/shared';
import { Platform, useWindowDimensions, type ViewStyle } from 'react-native';

export { breakpoints, colors, hues, radii, spacing, tileGradients };
export type { Hue };

export const FONT = {
  inter: { 400: 'Inter_400Regular', 500: 'Inter_500Medium', 600: 'Inter_600SemiBold', 700: 'Inter_700Bold' },
  display: { 600: 'PlusJakartaSans_600SemiBold', 700: 'PlusJakartaSans_700Bold', 800: 'PlusJakartaSans_800ExtraBold' },
  /** Arabic: Vazirmatn. */
  arabic: { 400: 'Vazirmatn_400Regular', 500: 'Vazirmatn_500Medium', 600: 'Vazirmatn_600SemiBold', 700: 'Vazirmatn_700Bold', 800: 'Vazirmatn_800ExtraBold' },
  /** Sorani Kurdish: Noto Kufi Arabic, a modern Kufi with every Kurdish letter (ڕ ڵ ێ ۆ ە ڤ) designed in. */
  kurdish: { 400: 'NotoKufiArabic_400Regular', 500: 'NotoKufiArabic_500Medium', 600: 'NotoKufiArabic_600SemiBold', 700: 'NotoKufiArabic_700Bold', 800: 'NotoKufiArabic_800ExtraBold' },
} as const;

export type Weight = 400 | 500 | 600 | 700 | 800;

/** The script font for a right-to-left language. */
export function rtlFont(lang: string, weight: Weight = 400): string {
  return (lang === 'ckb' ? FONT.kurdish : FONT.arabic)[weight];
}

/** Font for typed text (fields, search boxes) in the current language. */
export function inputFont(lang: string): string {
  return lang === 'ckb' ? FONT.kurdish[400] : lang === 'ar' ? FONT.arabic[400] : FONT.inter[400];
}

/** Soft, layered elevation (two shadows: a tight contact shadow and a wide ambient one). */
export function shadow(level: 1 | 2 | 3 = 1, tint = '15,23,42'): ViewStyle {
  const web = {
    1: `0 1px 2px rgba(${tint},.04), 0 4px 14px rgba(${tint},.06)`,
    2: `0 2px 4px rgba(${tint},.04), 0 12px 32px rgba(${tint},.09)`,
    3: `0 4px 10px rgba(${tint},.06), 0 24px 56px rgba(${tint},.16)`,
  }[level];
  const map = { 1: { o: 0.07, r: 10, y: 3, e: 2 }, 2: { o: 0.1, r: 20, y: 8, e: 5 }, 3: { o: 0.16, r: 32, y: 14, e: 10 } }[level];
  return Platform.select<ViewStyle>({
    web: { boxShadow: web } as ViewStyle,
    default: { shadowColor: `rgb(${tint})`, shadowOpacity: map.o, shadowRadius: map.r, shadowOffset: { width: 0, height: map.y }, elevation: map.e },
  })!;
}

/** The standard white surface: large radius, hairline edge, soft shadow. */
export function surface(level: 1 | 2 | 3 = 1): ViewStyle {
  return { backgroundColor: colors.white, borderRadius: radii.lg, borderWidth: 1, borderColor: 'rgba(15,23,42,0.06)', ...shadow(level) };
}

/** Web-only smooth transitions for hover and press. */
export const transition = Platform.OS === 'web' ? ({ transitionProperty: 'transform, box-shadow, background-color, border-color', transitionDuration: '180ms', transitionTimingFunction: 'cubic-bezier(.2,.8,.2,1)' } as ViewStyle) : {};

/** Which colour each icon gets in tiles, so every screen colours the same thing the same way. */
export const ICON_HUE: Record<string, Hue> = {
  home: 'emerald', calendar: 'blue', pill: 'violet', message: 'sky', record: 'indigo', flask: 'amber', syringe: 'pink',
  heart: 'rose', xray: 'indigo', scan: 'indigo', bed: 'teal', ambulance: 'rose', alert: 'rose', shield: 'emerald', card: 'slate',
  family: 'orange', medkit: 'rose', chart: 'blue', building: 'slate', users: 'violet', box: 'amber', activity: 'rose',
  stethoscope: 'teal', doc: 'indigo', pin: 'orange', qr: 'slate', search: 'blue', user: 'slate', globe: 'sky', clock: 'amber',
  lock: 'slate', check: 'emerald', plus: 'emerald', send: 'sky', video: 'sky', phone: 'emerald', layers: 'indigo', ruler: 'teal',
  drop: 'rose', bell: 'amber', sparkle: 'violet', grid: 'emerald',
};

export const TONE: Record<string, { bg: string; fg: string }> = {
  OK: { bg: colors.okBg, fg: colors.okFg },
  WARN: { bg: colors.warnBg, fg: colors.warnFg },
  BAD: { bg: colors.badBg, fg: colors.badFg },
  NEUTRAL: { bg: colors.neutralBg, fg: colors.neutralFg },
  INFO: { bg: colors.infoBg, fg: colors.infoFg },
};

/** Phone, tablet (iPad) or desktop (PC) layout. */
export function useLayout() {
  const { width, height } = useWindowDimensions();
  // A phone turned sideways is wide but very short: keep the phone layout rather than squeezing in the side menu.
  const shortPhone = height < 520 && width < breakpoints.desktop + 100;
  const size = shortPhone ? 'phone' : width >= breakpoints.desktop ? 'desktop' : width >= breakpoints.tablet ? 'tablet' : 'phone';
  return { width, size, wide: size !== 'phone', desktop: size === 'desktop' } as const;
}
