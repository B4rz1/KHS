import Svg, { Circle, Path } from 'react-native-svg';
import { MONO_DISC, PLUS, RAYS, WORD_EN, WORD_KHS, WORD_KHS_COMPACT, WORD_KU } from './marks';

/**
 * The KHS logo, drawn from the official logo pack (assets/brand). Follow the pack's rules:
 * never stretch, rotate, recolour or add shadows. Use `tone="dark"` (the pack's "-reverse"
 * versions) on dark green, the full horizontal logo only at 240px wide or more, and the
 * compact logo or the symbol alone anywhere smaller.
 */
export const BRAND = {
  gold: '#FDB913',
  green: '#0F7B42',
  forest: '#0B4A2B',
  red: '#E3232C',
  mist: '#F3F7F4',
  reverseSub: '#DCEFE3',
} as const;

type Tone = 'light' | 'dark' | 'white';

/** Sun and plus symbol. viewBox crops the pack's clear space; the container provides it. */
export function BrandSymbol({ size = 40, tone = 'light', label }: { size?: number; tone?: Tone; label?: string }) {
  const a11y = label ? { accessibilityLabel: label, role: 'img' as const } : { 'aria-hidden': true as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200" {...a11y}>
      {tone === 'white' ? (
        <>
          <Path d={RAYS} fill="#FFFFFF" />
          <Path d={MONO_DISC} fill="#FFFFFF" fillRule="evenodd" />
        </>
      ) : (
        <>
          <Path d={RAYS} fill={BRAND.gold} />
          <Circle cx={100} cy={100} r={54} fill={BRAND.gold} />
          <Path d={PLUS} fill={tone === 'dark' ? BRAND.forest : BRAND.green} />
        </>
      )}
    </Svg>
  );
}

/** Symbol + wordmark. `compact` is the symbol with "KHS" only (header bars, small spaces). */
export function BrandLogo({
  height = 48,
  layout = 'horizontal',
  tone = 'light',
  label = 'KHS – Kurdistan Health System',
}: {
  height?: number;
  layout?: 'horizontal' | 'compact';
  tone?: 'light' | 'dark';
  label?: string;
}) {
  const word = tone === 'dark' ? '#FFFFFF' : BRAND.forest;
  const sub = tone === 'dark' ? BRAND.reverseSub : BRAND.forest;
  // Tight box around the artwork (the pack's files add clear space around it).
  const W = 496;
  const H = 192;
  return (
    <Svg width={(height * W) / H} height={height} viewBox={`4 4 ${W} ${H}`} accessibilityLabel={label} role="img">
      <Path d={RAYS} fill={BRAND.gold} />
      <Circle cx={100} cy={100} r={54} fill={BRAND.gold} />
      <Path d={PLUS} fill={tone === 'dark' ? BRAND.forest : BRAND.green} />
      {layout === 'compact' ? (
        <Path d={WORD_KHS_COMPACT} fill={word} />
      ) : (
        <>
          <Path d={WORD_KHS} fill={word} />
          <Path d={WORD_EN} fill={sub} />
          <Path d={WORD_KU} fill={sub} />
        </>
      )}
    </Svg>
  );
}
