/**
 * KHS design tokens. Taken from the reference designs in /design-source.
 * Change colours here and both apps pick them up.
 */
export const colors = {
  primary: '#0B6B3A',
  primaryDark: '#08502B',
  primaryDeeper: '#0A5530',
  primaryTint: '#E3F1E8',
  primaryTint2: '#E6F2EA',

  emergency: '#C8102E',
  emergencyLight: '#E0313F',
  emergencyBorder: '#F2C4C9',

  flagRed: '#ED2024',
  flagWhite: '#FFFFFF',
  flagGreen: '#278E43',
  sunGold: '#FEBD11',
  sunGold2: '#FDB913',

  text: '#17211E',
  textSoft: '#3F4A44',
  muted: '#5B6662',
  muted2: '#56625C',
  border: '#E3E8E5',
  border2: '#E6EBE8',
  borderStrong: '#CAD3CD',
  white: '#FFFFFF',

  /** Patient home header gradient ("the bluish nice colour"). */
  headerFrom: '#276F5C',
  headerMid: '#2A7488',
  headerTo: '#2C5BB8',

  /** Soft app background: green-to-blue tint. */
  bgFrom: '#EAF2EE',
  bgMid: '#F3F6F4',
  bgTo: '#EEF2F9',

  warnBg: '#FBEBD3',
  warnFg: '#7A4600',
  badBg: '#FBE9E7',
  badFg: '#8C1D18',
  neutralBg: '#E8EEEA',
  neutralFg: '#3F4845',
  okBg: '#E3F1E8',
  okFg: '#0A5530',
  infoBg: '#E4ECF8',
  infoFg: '#24539E',
  goldBg: '#FDF1D6',
  goldFg: '#7A5200',
} as const;

/** Coloured "Your health" tiles: [from, to] gradients. */
export const tileGradients = {
  prescriptions: ['#1C9A5B', '#0B6B3A'],
  appointments: ['#4F86E8', '#2C5BB8'],
  results: ['#9B6BE0', '#6B3FB5'],
  vaccinations: ['#33AE98', '#1F7A6B'],
  conditions: ['#F04E62', '#C8102E'],
  documents: ['#E0A32E', '#A86A00'],
} as const;

export const radii = { sm: 10, md: 14, lg: 18, xl: 20, pill: 999 } as const;
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;

export const fonts = {
  heading: 'PlusJakartaSans_800ExtraBold',
  headingSemi: 'PlusJakartaSans_700Bold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemi: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
  arabic: 'NotoSansArabic_400Regular',
  arabicBold: 'NotoSansArabic_700Bold',
} as const;
