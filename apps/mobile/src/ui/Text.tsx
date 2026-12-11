import { Text as RNText, type TextProps, type TextStyle } from 'react-native';
import { useLang } from '@/lib/i18n';
import { colors, FONT } from './theme';

type Variant = 'display' | 'h1' | 'h2' | 'h3' | 'title' | 'body' | 'bodyStrong' | 'small' | 'smallStrong' | 'caption' | 'overline';

/** Type scale: large, clear text for every age group. */
const SIZES: Record<Variant, { size: number; line: number; weight: 400 | 500 | 600 | 700 | 800 }> = {
  display: { size: 32, line: 40, weight: 700 },
  h1: { size: 28, line: 36, weight: 700 },
  h2: { size: 22, line: 30, weight: 700 },
  h3: { size: 19, line: 26, weight: 700 },
  title: { size: 17, line: 24, weight: 600 },
  body: { size: 16, line: 24, weight: 400 },
  bodyStrong: { size: 16, line: 24, weight: 600 },
  small: { size: 14, line: 20, weight: 400 },
  smallStrong: { size: 14, line: 20, weight: 600 },
  caption: { size: 13, line: 18, weight: 400 },
  overline: { size: 13, line: 18, weight: 600 },
};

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
  const fontFamily = rtl ? FONT.arabic[w] : FONT.inter[w >= 700 ? 700 : (w as 400 | 500 | 600)];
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
        },
        style,
      ]}
    />
  );
}
