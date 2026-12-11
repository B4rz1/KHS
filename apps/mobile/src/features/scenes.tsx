import Svg, { Circle, Defs, G, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';
import { colors } from '@/ui/theme';
import { SUN_PATH } from '@/ui/Flag';

/** A Kurdistan flag whose fly end ripples. `t` is time in ms. */
export function WavingFlag({ width = 120, t }: { width?: number; t: number }) {
  const h = width * (2 / 3);
  const strips = 24;
  const w = 36 / strips;
  const parts = [];
  for (let i = 0; i < strips; i++) {
    const x = i * w;
    const dy = Math.sin(t / 220 - i * 0.45) * (i / strips) * 2.2;
    parts.push(
      <G key={i} transform={`translate(0 ${dy})`}>
        <Rect x={x} y={0} width={w + 0.2} height={8} fill={colors.flagRed} />
        <Rect x={x} y={8} width={w + 0.2} height={8} fill={colors.flagWhite} />
        <Rect x={x} y={16} width={w + 0.2} height={8} fill={colors.flagGreen} />
      </G>,
    );
  }
  const sunDy = Math.sin(t / 220 - 12 * 0.45) * 0.5 * 2.2;
  return (
    <Svg width={width} height={h + 6} viewBox="0 -3 36 30">
      {parts}
      <Path d={SUN_PATH} fill={colors.sunGold} transform={`translate(18 ${12 + sunDy}) scale(0.6) translate(-12 -12)`} />
    </Svg>
  );
}

export function Mountains({ width, rise }: { width: number; rise: number }) {
  const h = width * 0.55;
  return (
    <Svg width={width} height={h} viewBox="0 0 390 215" style={{ transform: [{ translateY: (1 - rise) * 80 }] }}>
      <Defs>
        <LinearGradient id="m1" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#3E8A5E" />
          <Stop offset="1" stopColor="#0B6B3A" />
        </LinearGradient>
        <LinearGradient id="m2" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#2A6E8A" />
          <Stop offset="1" stopColor="#1E4E6E" />
        </LinearGradient>
      </Defs>
      <Polygon points="0,215 0,120 60,70 110,110 170,40 230,105 290,60 340,95 390,70 390,215" fill="url(#m2)" opacity={0.8} />
      <Polygon points="170,40 152,62 165,58 175,66 188,56" fill="#FFFFFF" opacity={0.9} />
      <Polygon points="290,60 278,75 290,71 300,76" fill="#FFFFFF" opacity={0.85} />
      <Polygon points="0,215 0,160 70,120 130,150 200,100 260,145 330,115 390,150 390,215" fill="url(#m1)" />
    </Svg>
  );
}

/** Erbil Citadel on its mound, with a Kurdistan flag. */
export function Citadel({ width, t }: { width: number; t: number }) {
  const h = width * 0.62;
  const wave = (i: number) => Math.sin(t / 220 - i * 0.6) * (i / 6) * 2;
  return (
    <Svg width={width} height={h} viewBox="0 0 390 240">
      <Path d="M0 240 L40 175 Q195 140 350 175 L390 240 Z" fill="#C8A26B" />
      <Path d="M40 175 Q195 140 350 175 L330 160 Q195 128 60 160 Z" fill="#B48A52" />
      <Rect x={70} y={110} width={250} height={55} fill="#D9B98A" />
      {Array.from({ length: 13 }).map((_, i) => (
        <Rect key={i} x={70 + i * 19.6} y={102} width={11} height={10} fill="#D9B98A" />
      ))}
      <Rect x={60} y={95} width={26} height={70} fill="#CDAA76" />
      <Rect x={304} y={95} width={26} height={70} fill="#CDAA76" />
      <Path d="M180 165 L180 135 Q195 118 210 135 L210 165 Z" fill="#6E4F2A" />
      {[100, 130, 250, 280].map((x) => (
        <Rect key={x} x={x} y={128} width={8} height={14} rx={4} fill="#8A6A3E" />
      ))}
      <Rect x={194} y={40} width={3} height={64} fill="#5B4A36" />
      <G transform="translate(197 42)">
        {Array.from({ length: 6 }).map((_, i) => (
          <G key={i} transform={`translate(0 ${wave(i)})`}>
            <Rect x={i * 7} y={0} width={7.3} height={8} fill={colors.flagRed} />
            <Rect x={i * 7} y={8} width={7.3} height={8} fill={colors.flagWhite} />
            <Rect x={i * 7} y={16} width={7.3} height={8} fill={colors.flagGreen} />
          </G>
        ))}
        <Path d={SUN_PATH} fill={colors.sunGold} transform={`translate(21 ${12 + wave(3)}) scale(0.5) translate(-12 -12)`} />
      </G>
    </Svg>
  );
}

/** A Peshmerga in olive uniform with a Kurdistan flag shoulder patch, raising his hand to salute. */
export function Peshmerga({ size = 260, salute }: { size?: number; salute: number }) {
  // salute: 0 = arm down, 1 = hand at the brow
  const angle = -150 * salute;
  return (
    <Svg width={size} height={(size * 340) / 300} viewBox="0 0 300 340" accessibilityLabel="A Peshmerga saluting">
      <Circle cx={150} cy={170} r={140} fill="#E7EDE3" />
      {/* body and uniform */}
      <Path d="M68 340 L88 228 Q150 200 212 228 L232 340 Z" fill="#5B6B3A" />
      <Path d="M150 214 L150 340" stroke="#4A582F" strokeWidth={2} />
      <Rect x={96} y={262} width={108} height={14} rx={3} fill="#3F4A26" />
      <Rect x={142} y={262} width={16} height={14} rx={2} fill="#B39B5C" />
      {/* left arm down */}
      <Path d="M94 232 Q82 280 92 330" stroke="#4E5D31" strokeWidth={28} strokeLinecap="round" fill="none" />
      {/* flag patch on the left shoulder */}
      <G transform="translate(84 238) scale(0.5)">
        <Rect width={36} height={8} fill={colors.flagRed} />
        <Rect y={8} width={36} height={8} fill={colors.flagWhite} />
        <Rect y={16} width={36} height={8} fill={colors.flagGreen} />
        <Path d={SUN_PATH} fill={colors.sunGold} transform="translate(18 12) scale(0.6) translate(-12 -12)" />
      </G>
      {/* neck and head */}
      <Rect x={139} y={180} width={22} height={34} rx={8} fill="#C98A5E" />
      <Circle cx={113} cy={150} r={8} fill="#D59A6E" />
      <Circle cx={187} cy={150} r={8} fill="#D59A6E" />
      <Path d="M114 150 Q114 112 150 110 Q186 112 186 150 Q186 192 150 194 Q114 192 114 150 Z" fill="#D9A27A" />
      <Path d="M131 142 Q137 137 143 141" stroke="#2B1F18" strokeWidth={3} fill="none" strokeLinecap="round" />
      <Path d="M157 141 Q163 137 169 142" stroke="#2B1F18" strokeWidth={3} fill="none" strokeLinecap="round" />
      <Circle cx={137} cy={152} r={3.6} fill="#2B1F18" />
      <Circle cx={163} cy={152} r={3.6} fill="#2B1F18" />
      <Path d="M130 172 Q140 164 150 169 Q160 164 170 172 Q160 177 150 174 Q140 177 130 172 Z" fill="#2B1F18" />
      <Path d="M141 182 Q150 187 159 182" stroke="#8C3B2E" strokeWidth={2.5} fill="none" strokeLinecap="round" />
      {/* traditional red and white headscarf */}
      <Path d="M110 138 Q108 92 150 88 Q192 92 190 138 Q170 122 150 122 Q130 122 110 138 Z" fill="#F4F1EA" stroke="#B3261E" strokeWidth={2} />
      {[118, 132, 146, 160, 174].map((x) => (
        <Path key={x} d={`M${x} 98 L${x + 6} 126`} stroke="#B3261E" strokeWidth={2.4} />
      ))}
      {/* saluting arm */}
      <G transform={`rotate(${angle} 206 228)`}>
        <Path d="M206 228 Q230 262 236 300" stroke="#4E5D31" strokeWidth={28} strokeLinecap="round" fill="none" />
        <Rect x={226} y={298} width={22} height={26} rx={8} fill="#D9A27A" />
      </G>
    </Svg>
  );
}
