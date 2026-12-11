import QR from 'qrcode';
import { useMemo } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

/** QR code drawn with SVG (works on phones and the web, no network). */
export function QRCode({ value, size = 160, color = '#17211E' }: { value: string; size?: number; color?: string }) {
  const { d, n } = useMemo(() => {
    const qr = QR.create(value, { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    let path = '';
    for (let y = 0; y < count; y++) for (let x = 0; x < count; x++) if (qr.modules.get(x, y)) path += `M${x} ${y}h1v1h-1z`;
    return { d: path, n: count };
  }, [value]);
  return (
    <Svg width={size} height={size} viewBox={`-2 -2 ${n + 4} ${n + 4}`} accessibilityLabel="QR code">
      <Rect x={-2} y={-2} width={n + 4} height={n + 4} fill="#FFFFFF" />
      <Path d={d} fill={color} />
    </Svg>
  );
}
