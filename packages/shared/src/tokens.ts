/**
 * KHS design tokens: a calm, accessible public-service style (inspired by the NHS design system),
 * in the KHS brand colours from the logo pack: Zagros Green, Deep Forest, Roj Gold (the sun only,
 * never text), Newroz Red (urgent and emergency only) and Mist. Change values here and every app picks them up.
 * Colour pairs meet WCAG 2.2 AA contrast for text.
 */
export const colors = {
  /** Zagros Green: buttons, active navigation, the plus in the logo. */
  primary: '#0F7B42',
  primaryDark: '#0C6436',
  primaryDeeper: '#0B4A2B',
  primaryTint: '#E3F2E9',
  primaryTint2: '#F1F8F3',
  /** Bright accent used in gradients and on dark surfaces. */
  accent: '#16924F',
  accentSoft: '#8FD4A8',
  /** Links and secondary actions. */
  link: '#2563EB',
  linkVisited: '#6D28D9',
  /** Keyboard focus (high-visibility yellow). */
  focus: '#FACC15',

  emergency: '#E3232C',
  emergencyLight: '#EF4444',
  emergencyDark: '#B91C1C',
  emergencyBorder: '#FECACA',

  flagRed: '#E3232C',
  flagWhite: '#FFFFFF',
  flagGreen: '#0F7B42',
  sunGold: '#FDB913',
  sunGold2: '#FDB913',

  text: '#0F172A',
  textSoft: '#334155',
  muted: '#5B6779',
  muted2: '#64748B',
  border: '#E2E8F0',
  border2: '#EDF1F6',
  borderStrong: '#CBD5E1',
  inputBorder: '#7B889A',
  white: '#FFFFFF',

  /** Dark surfaces: side menu, hero banners, sign-in panel. */
  headerFrom: '#072E1B',
  headerMid: '#0B4A2B',
  headerTo: '#0F7B42',
  ink: '#05200F',
  inkSoft: '#0A3520',

  /** Page background. */
  bgFrom: '#F3F7F4',
  bgMid: '#F3F7F4',
  bgTo: '#F3F7F4',

  warnBg: '#FEF3C7',
  warnFg: '#92400E',
  badBg: '#FEE2E2',
  badFg: '#991B1B',
  neutralBg: '#EEF2F6',
  neutralFg: '#334155',
  okBg: '#D1FAE5',
  okFg: '#0C6436',
  infoBg: '#DBEAFE',
  infoFg: '#1E40AF',
  goldBg: '#FEF3C7',
  goldFg: '#92400E',
} as const;

/** Gradient pairs (light to deep) for icon tiles. White icons sit on the deep end. */
export const hues = {
  emerald: ['#16924F', '#0F7B42'],
  teal: ['#14B8A6', '#0F766E'],
  sky: ['#0EA5E9', '#0369A1'],
  blue: ['#3B82F6', '#1D4ED8'],
  indigo: ['#6366F1', '#4338CA'],
  violet: ['#8B5CF6', '#6D28D9'],
  pink: ['#EC4899', '#BE185D'],
  rose: ['#F43F5E', '#BE123C'],
  orange: ['#F97316', '#C2410C'],
  amber: ['#F59E0B', '#B45309'],
  slate: ['#64748B', '#334155'],
} as const;
export type Hue = keyof typeof hues;

/** Kept for compatibility; the professional design uses one colour for icons. */
export const tileGradients = {
  prescriptions: ['#00703C', '#00703C'],
  appointments: ['#00703C', '#00703C'],
  results: ['#00703C', '#00703C'],
  vaccinations: ['#00703C', '#00703C'],
  conditions: ['#00703C', '#00703C'],
  documents: ['#00703C', '#00703C'],
} as const;

export const radii = { sm: 8, md: 12, lg: 20, xl: 28, pill: 999 } as const;
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** Breakpoints for phone, tablet and desktop layouts. */
export const breakpoints = { tablet: 768, desktop: 1024 } as const;

export const fonts = {
  heading: 'PlusJakartaSans_800ExtraBold',
  headingSemi: 'PlusJakartaSans_700Bold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemi: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
  arabic: 'Vazirmatn_400Regular',
  arabicBold: 'Vazirmatn_700Bold',
  kurdish: 'NotoKufiArabic_400Regular',
  kurdishBold: 'NotoKufiArabic_700Bold',
} as const;
