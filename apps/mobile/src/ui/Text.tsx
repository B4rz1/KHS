import { Children, isValidElement, type ReactNode } from 'react';
import { StyleSheet, Text as RNText, type TextProps, type TextStyle } from 'react-native';
import { useLang } from '@/lib/i18n';
import { colors, FONT, rtlFont, type Weight } from './theme';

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

const ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;

/** True if any text inside is written in Arabic script (Kurdish or Arabic). */
function hasArabicScript(node: ReactNode): boolean {
  let found = false;
  Children.forEach(node, (c) => {
    if (found) return;
    if (typeof c === 'string') found = ARABIC_SCRIPT.test(c);
    else if (isValidElement<{ children?: ReactNode }>(c)) found = hasArabicScript(c.props.children);
  });
  return found;
}

/** Weight named in a font family such as Inter_600SemiBold. */
function weightOf(family: string): Weight {
  const m = family.match(/_(\d)00/);
  const w = m ? Number(m[1]) * 100 : 400;
  return (w >= 800 ? 800 : w < 400 ? 400 : w) as Weight;
}

/**
 * Kurdish and Arabic letters join and carry marks above and below (ڕ ڵ ێ ۆ), so right-to-left text:
 * never gets letter spacing (it breaks the joins), always gets room between lines, and is drawn in the
 * language's own font even when a screen asked for a Latin font.
 */
const LINE = { ckb: 1.75, ar: 1.62 } as const;

/** Text in the right font for the language: Inter, Noto Kufi Arabic for Kurdish, Vazirmatn for Arabic. */
export function Text({ variant = 'body', color = colors.text, weight, align = 'start', style, ...rest }: KTextProps) {
  const { rtl, lang } = useLang();
  const v = SIZES[variant];
  const w = weight ?? v.weight;
  const head = HEADING[variant];
  const fontFamily = rtl ? rtlFont(lang, w) : head !== undefined && w >= 600 ? FONT.display[w >= 800 ? 800 : w >= 700 ? 700 : 600] : FONT.inter[w >= 700 ? 700 : (w as 400 | 500 | 600)];
  const textAlign: TextStyle['textAlign'] = align === 'start' ? (rtl ? 'right' : 'left') : align;
  // Kufi letters are wide and tall: set Kurdish a touch smaller so lines hold as many words.
  const size = lang === 'ckb' ? Math.round(v.size * 0.94 * 10) / 10 : v.size;
  const base: TextStyle = {
    fontFamily,
    fontSize: size,
    lineHeight: rtl ? Math.round(size * LINE[lang as 'ckb' | 'ar']) : v.line,
    color,
    textAlign,
    writingDirection: rtl ? 'rtl' : 'ltr',
    ...(head !== undefined && !rtl ? { letterSpacing: head } : null),
    ...(variant === 'overline' ? ({ letterSpacing: rtl ? 0 : 0.8, textTransform: rtl ? undefined : 'uppercase' } as TextStyle) : null),
  };
  let extra = style;
  if (rtl && style) {
    const flat = { ...(StyleSheet.flatten(style) as TextStyle) };
    const arabic = hasArabicScript(rest.children);
    if (arabic) {
      delete flat.letterSpacing;
      if (typeof flat.fontFamily === 'string' && !flat.fontFamily.startsWith(lang === 'ckb' ? 'NotoKufi' : 'Vazirmatn')) flat.fontFamily = rtlFont(lang, weightOf(flat.fontFamily));
      const fs = flat.fontSize ?? size;
      const minLine = Math.round(fs * LINE[lang as 'ckb' | 'ar']);
      if (flat.lineHeight !== undefined && flat.lineHeight < minLine) flat.lineHeight = minLine;
      else if (flat.fontSize !== undefined && flat.lineHeight === undefined) flat.lineHeight = minLine;
    }
    extra = flat;
  }
  return <RNText {...rest} style={[base, extra]} />;
}
