import { Text as RNText, type TextProps, type TextStyle } from 'react-native';
import { useLang } from '@/lib/i18n';
import { colors, FONT } from './theme';

type Variant = 'display' | 'h1' | 'h2' | 'h3' | 'title' | 'body' | 'bodyStrong' | 'small' | 'smallStrong' | 'caption' | 'overline';

/** Type scale: large, clear text for every age group. */
const SIZES: Record<Variant, { size: number; line: number; weight: 400 | 500 | 600 | 700 | 800 }> = {
  display: { size: 34, line: 42, weight: 800 },
  h1: { size: 28, line: 36, weight: 800 },
  h2: { size: 21, line: 28, weight: 700 },
  h3: { size: 18, line: 25, weight: 700 },
  title: { size: 17, line: 24, weight: 600 },
  body: { size: 16, line: 24, weight: 400 },
  bodyStrong: { size: 16, line: 24, weight: 600 },
  small: { size: 14, line: 20, weight: 400 },
  smallStrong: { size: 14, line: 20, weight: 600 },
  caption: { size: 13, line: 18, weight: 400 },
  overline: { size: 12, line: 16, weight: 700 },
};

/** Headings use Plus Jakarta Sans (Latin) with tighter letter spacing; body text uses Inter. */
const HEADING: Partial<Record<Variant, number>> = { display: -0.9, h1: -0.6, h2: -0.35, h3: -0.2 };

export interface KTextProps extends TextProps {
  variant?: Variant;
  color?: string;
  weight?: 400 | 500 | 600 | 700 | 800;
  align?: 'auto' | 'left' | 'right' | 'center' | 'start';
}

/** Text in the right font for the language: Inter, or Noto Sans Arabic for Kurdish and Arabic. */
export function Text({ variant = 'body', color = colors.text, weight, align = 'start', style, ...rest }: KTextProps) {
  const { rtl } = useLang();
  const v = SIZES[variant];
  const w = weight ?? v.weight;
  const head = HEADING[variant];
  const fontFamily = rtl ? FONT.arabic[w] : head !== undefined && w >= 600 ? FONT.display[w >= 800 ? 800 : w >= 700 ? 700 : 600] : FONT.inter[w >= 700 ? 700 : (w as 400 | 500 | 600)];
  const textAlign: TextStyle['textAlign'] = align === 'start' ? (rtl ? 'right' : 'left') : align;
  return (
    <RNText
      {...rest}
      style={[
        {
          fontFamily,
          fontSize: v.size,
          lineHeight: rtl ? Math.round(v.line * 1.15) : v.line,
          color,
          textAlign,
          writingDirection: rtl ? 'rtl' : 'ltr',
          ...(head !== undefined && !rtl ? { letterSpacing: head } : null),
          ...(variant === 'overline' ? { letterSpacing: rtl ? 0 : 0.8, textTransform: rtl ? undefined : 'uppercase' } as TextStyle : null),
        },
        style,
      ]}
    />
  );
}
