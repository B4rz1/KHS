/**
 * KHS design tokens: a calm, accessible public-service style (inspired by the NHS design system),
 * in the KHS green. Change values here and every app picks them up.
 * Colour pairs meet WCAG 2.2 AA contrast for text.
 */
export const colors = {
  /** Brand green: buttons, active navigation, key headings. */
  primary: '#00703C',
  primaryDark: '#005A30',
  primaryDeeper: '#004B28',
  primaryTint: '#E6F2EC',
  primaryTint2: '#EEF6F1',
  /** Links and secondary actions. */
  link: '#005EB8',
  linkVisited: '#330072',
  /** Keyboard focus (high-visibility yellow, as public-service sites use). */
  focus: '#FFEB3B',

  emergency: '#D5281B',
  emergencyLight: '#D5281B',
  emergencyDark: '#AA2016',
  emergencyBorder: '#F2C4C0',

  flagRed: '#ED2024',
  flagWhite: '#FFFFFF',
  flagGreen: '#278E43',
  sunGold: '#FEBD11',
  sunGold2: '#FDB913',

  text: '#212B32',
  textSoft: '#3B4A53',
  muted: '#4C6272',
  muted2: '#4C6272',
  border: '#DCE3E7',
  border2: '#E9EEF1',
  borderStrong: '#AEB7BD',
  inputBorder: '#4C6272',
  white: '#FFFFFF',

  /** Top bar of the app. */
  headerFrom: '#004B28',
  headerMid: '#004B28',
  headerTo: '#004B28',

  /** Page background. */
  bgFrom: '#F3F6F8',
  bgMid: '#F3F6F8',
  bgTo: '#F3F6F8',

  warnBg: '#FFF4D6',
  warnFg: '#6B4A00',
  badBg: '#FBE9E7',
  badFg: '#8C1D18',
  neutralBg: '#E8EDEE',
  neutralFg: '#3B4A53',
  okBg: '#E6F2EC',
  okFg: '#004B28',
  infoBg: '#E6EFF8',
  infoFg: '#003D78',
  goldBg: '#FFF4D6',
  goldFg: '#6B4A00',
} as const;

/** Kept for compatibility; the professional design uses one colour for icons. */
export const tileGradients = {
  prescriptions: ['#00703C', '#00703C'],
  appointments: ['#00703C', '#00703C'],
  results: ['#00703C', '#00703C'],
  vaccinations: ['#00703C', '#00703C'],
  conditions: ['#00703C', '#00703C'],
  documents: ['#00703C', '#00703C'],
} as const;

export const radii = { sm: 6, md: 10, lg: 14, xl: 20, pill: 999 } as const;
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** Breakpoints for phone, tablet and desktop layouts. */
export const breakpoints = { tablet: 768, desktop: 1024 } as const;

export const fonts = {
  heading: 'Inter_700Bold',
  headingSemi: 'Inter_600SemiBold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemi: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
  arabic: 'NotoSansArabic_400Regular',
  arabicBold: 'NotoSansArabic_700Bold',
} as const;
