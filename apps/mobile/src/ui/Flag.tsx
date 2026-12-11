import Svg, { Path, Rect } from 'react-native-svg';
import { colors } from './theme';

export const SUN_PATH =
  'M12.00 2.00 L12.92 5.87 L14.95 2.44 L14.69 6.41 L17.63 3.74 L16.22 7.46 L19.82 5.77 L17.37 8.90 L21.31 8.35 L18.04 10.62 L21.97 11.25 L18.18 12.46 L21.75 14.23 L17.77 14.27 L20.66 17.00 L16.85 15.87 L18.80 19.33 L15.49 17.12 L16.34 21.01 L13.83 17.92 L13.49 21.89 L12.00 18.20 L10.51 21.89 L10.17 17.92 L7.66 21.01 L8.51 17.12 L5.20 19.33 L7.15 15.87 L3.34 17.00 L6.23 14.27 L2.25 14.23 L5.82 12.46 L2.03 11.25 L5.96 10.62 L2.69 8.35 L6.63 8.90 L4.18 5.77 L7.78 7.46 L6.37 3.74 L9.31 6.41 L9.05 2.44 L11.08 5.87Z';

/** Flag of Kurdistan: red, white and green with the 21-ray gold sun. */
export function Flag({ width = 36, label = 'Flag of Kurdistan' }: { width?: number; label?: string }) {
  const h = (width * 2) / 3;
  return (
    <Svg width={width} height={h} viewBox="0 0 36 24" accessibilityLabel={label} role="img">
      <Rect width={36} height={8} fill={colors.flagRed} />
      <Rect y={8} width={36} height={8} fill={colors.flagWhite} />
      <Rect y={16} width={36} height={8} fill={colors.flagGreen} />
      <Path d={SUN_PATH} fill={colors.sunGold} transform="translate(18 12) scale(0.6) translate(-12 -12)" />
    </Svg>
  );
}

export function Sun({ size = 24, color = colors.sunGold, opacity = 1 }: { size?: number; color?: string; opacity?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" opacity={opacity}>
      <Path d={SUN_PATH} fill={color} />
    </Svg>
  );
}
