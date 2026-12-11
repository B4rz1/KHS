import { colors, radii, spacing, tileGradients } from '@khs/shared';
import { Platform, type ViewStyle } from 'react-native';

export { colors, radii, spacing, tileGradients };

export const FONT = {
  inter: { 400: 'Inter_400Regular', 500: 'Inter_500Medium', 600: 'Inter_600SemiBold', 700: 'Inter_700Bold' },
  jakarta: { 600: 'PlusJakartaSans_600SemiBold', 700: 'PlusJakartaSans_700Bold', 800: 'PlusJakartaSans_800ExtraBold' },
  arabic: { 400: 'NotoSansArabic_400Regular', 500: 'NotoSansArabic_500Medium', 600: 'NotoSansArabic_600SemiBold', 700: 'NotoSansArabic_700Bold', 800: 'NotoSansArabic_800ExtraBold' },
} as const;

/** Soft card shadow used across the designs. */
export function shadow(level: 1 | 2 | 3 = 1): ViewStyle {
  const map = {
    1: { opacity: 0.06, radius: 14, y: 4, elevation: 2 },
    2: { opacity: 0.12, radius: 24, y: 8, elevation: 5 },
    3: { opacity: 0.18, radius: 30, y: 12, elevation: 10 },
  }[level];
  return Platform.select<ViewStyle>({
    web: { boxShadow: `0 ${map.y}px ${map.radius}px rgba(8,40,22,${map.opacity})` } as ViewStyle,
    default: { shadowColor: '#082816', shadowOpacity: map.opacity, shadowRadius: map.radius / 2, shadowOffset: { width: 0, height: map.y / 2 }, elevation: map.elevation },
  })!;
}

export const TONE: Record<string, { bg: string; fg: string }> = {
  OK: { bg: colors.okBg, fg: colors.okFg },
  WARN: { bg: colors.warnBg, fg: colors.warnFg },
  BAD: { bg: colors.badBg, fg: colors.badFg },
  NEUTRAL: { bg: colors.neutralBg, fg: colors.neutralFg },
  INFO: { bg: colors.infoBg, fg: colors.infoFg },
};
