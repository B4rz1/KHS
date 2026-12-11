import { breakpoints, colors, radii, spacing, tileGradients } from '@khs/shared';
import { Platform, useWindowDimensions, type ViewStyle } from 'react-native';

export { breakpoints, colors, radii, spacing, tileGradients };

export const FONT = {
  inter: { 400: 'Inter_400Regular', 500: 'Inter_500Medium', 600: 'Inter_600SemiBold', 700: 'Inter_700Bold' },
  arabic: { 400: 'NotoSansArabic_400Regular', 500: 'NotoSansArabic_500Medium', 600: 'NotoSansArabic_600SemiBold', 700: 'NotoSansArabic_700Bold', 800: 'NotoSansArabic_800ExtraBold' },
} as const;

/** Very light elevation. Public-service design relies on borders, not heavy shadows. */
export function shadow(level: 1 | 2 | 3 = 1): ViewStyle {
  const map = { 1: { o: 0.05, r: 2, y: 1, e: 1 }, 2: { o: 0.08, r: 6, y: 2, e: 2 }, 3: { o: 0.14, r: 16, y: 6, e: 6 } }[level];
  return Platform.select<ViewStyle>({
    web: { boxShadow: `0 ${map.y}px ${map.r}px rgba(33,43,50,${map.o})` } as ViewStyle,
    default: { shadowColor: '#212B32', shadowOpacity: map.o, shadowRadius: map.r, shadowOffset: { width: 0, height: map.y }, elevation: map.e },
  })!;
}

export const TONE: Record<string, { bg: string; fg: string }> = {
  OK: { bg: colors.okBg, fg: colors.okFg },
  WARN: { bg: colors.warnBg, fg: colors.warnFg },
  BAD: { bg: colors.badBg, fg: colors.badFg },
  NEUTRAL: { bg: colors.neutralBg, fg: colors.neutralFg },
  INFO: { bg: colors.infoBg, fg: colors.infoFg },
};

/** Phone, tablet (iPad) or desktop (PC) layout. */
export function useLayout() {
  const { width } = useWindowDimensions();
  const size = width >= breakpoints.desktop ? 'desktop' : width >= breakpoints.tablet ? 'tablet' : 'phone';
  return { width, size, wide: size !== 'phone', desktop: size === 'desktop' } as const;
}
