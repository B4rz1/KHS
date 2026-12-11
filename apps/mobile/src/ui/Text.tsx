import { Text as RNText, type TextProps, type TextStyle } from 'react-native';
import { useLang } from '@/lib/i18n';
import { colors, FONT } from './theme';

type Variant = 'display' | 'h1' | 'h2' | 'h3' | 'title' | 'body' | 'bodyStrong' | 'small' | 'smallStrong' | 'caption' | 'overline';

const SIZES: Record<Variant, { size: number; line: number; weight: 400 | 500 | 600 | 700 | 800; heading?: boolean }> = {
  display: { size: 30, line: 34, weight: 800, heading: true },
  h1: { size: 26, line: 32, weight: 800, heading: true },
  h2: { size: 20, line: 26, weight: 700, heading: true },
  h3: { size: 17, line: 22, weight: 700, heading: true },
  title: { size: 16, line: 22, weight: 600 },
  body: { size: 15, line: 22, weight: 400 },
  bodyStrong: { size: 15, line: 22, weight: 600 },
  small: { size: 13, line: 18, weight: 400 },
  smallStrong: { size: 13, line: 18, weight: 600 },
  caption: { size: 12, line: 16, weight: 500 },
  overline: { size: 12, line: 16, weight: 700 },
};

export interface KTextProps extends TextProps {
  variant?: Variant;
  color?: string;
  weight?: 400 | 500 | 600 | 700 | 800;
  align?: 'auto' | 'left' | 'right' | 'center' | 'start';
}

/** Text that picks the right font for the language (Noto Sans Arabic for Sorani and Arabic). */
export function Text({ variant = 'body', color = colors.text, weight, align = 'start', style, ...rest }: KTextProps) {
  const { rtl } = useLang();
  const v = SIZES[variant];
  const w = weight ?? v.weight;
  let fontFamily: string;
  if (rtl) fontFamily = FONT.arabic[w];
  else if (v.heading) fontFamily = FONT.jakarta[w >= 800 ? 800 : w >= 700 ? 700 : 600];
  else fontFamily = FONT.inter[w >= 700 ? 700 : (w as 400 | 500 | 600)];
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
          letterSpacing: variant === 'overline' && !rtl ? 0.8 : 0,
        },
        style,
      ]}
    />
  );
}
