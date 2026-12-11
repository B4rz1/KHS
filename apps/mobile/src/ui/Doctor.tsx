import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Pattern, Rect } from 'react-native-svg';
import { SUN_PATH } from './Flag';
import { useTicker } from './useTicker';

/**
 * The KHS doctor: white coat and stethoscope over Kurdish clothes, red and black
 * jamadani headscarf and striped sash. "wave" on the hello screen, "explain" on the slides.
 * A simple drawing from the designs; a professional illustration or Lottie file can replace it.
 */
export function Doctor({ size = 300, mode = 'wave', sun = true, crop }: { size?: number; mode?: 'wave' | 'explain' | 'still'; sun?: boolean; crop?: 'face' }) {
  const t = useTicker(mode !== 'still');
  const wave = mode === 'wave' ? Math.sin(t / 175) * 14 : 0;
  const explain = mode === 'explain' ? Math.sin((t / 1800) * Math.PI * 2) * 6 : 0;
  const talk = mode === 'explain' ? 0.55 + Math.abs(Math.sin(t / 160)) * 0.45 : 1;
  const blinkPhase = (t % 3500) / 3500;
  const eye = blinkPhase > 0.94 && blinkPhase < 0.98 ? 0.15 : 1;
  const sunAngle = (t / 40000) * 360;
  const viewBox = crop === 'face' ? '100 84 100 100' : '0 0 300 340';
  const height = crop === 'face' ? size : (size * 340) / 300;

  return (
    <Svg width={size} height={height} viewBox={viewBox} accessibilityLabel="The KHS doctor waving hello" role="img">
      <Defs>
        <Pattern id="jam" width={8} height={8} patternUnits="userSpaceOnUse">
          <Rect width={8} height={8} fill="#F4F1EA" />
          <Rect width={4} height={4} fill="#1E1E1E" />
          <Rect x={4} y={4} width={4} height={4} fill="#B3261E" />
        </Pattern>
        <ClipPath id="disc">
          <Circle cx={150} cy={170} r={140} />
        </ClipPath>
      </Defs>
      <Circle cx={150} cy={170} r={140} fill="#E3F1E8" />
      <G clipPath="url(#disc)">
        {sun ? (
          <G opacity={0.35} transform={`rotate(${sunAngle} 150 150)`}>
            <Path d={SUN_PATH} fill="#FEBD11" transform="translate(150 150) scale(9) translate(-12 -12)" />
          </G>
        ) : null}
        {/* left arm */}
        <Path d="M98 232 Q86 280 96 330" stroke="#E3E8E5" strokeWidth={30} strokeLinecap="round" fill="none" />
        <Path d="M98 232 Q86 280 96 330" stroke="#FFFFFF" strokeWidth={26} strokeLinecap="round" fill="none" />
        {/* coat */}
        <Path d="M70 340 L92 226 Q150 198 208 226 L230 340 Z" fill="#FFFFFF" stroke="#DCE3DF" strokeWidth={2} />
        <Path d="M128 214 L150 262 L172 214 Q150 206 128 214 Z" fill="#C79A5B" />
        <Path d="M150 214 L150 262" stroke="#A97E44" strokeWidth={1.5} />
        <Path d="M128 214 L118 260 L150 262 Z" fill="#F7F9F8" />
        <Path d="M172 214 L182 260 L150 262 Z" fill="#F7F9F8" />
        {/* sash */}
        <Rect x={92} y={276} width={116} height={26} rx={4} fill="#B3261E" />
        <Rect x={92} y={281} width={116} height={4} fill="#E9B949" />
        <Rect x={92} y={290} width={116} height={3} fill="#2E7D4F" />
        <Rect x={92} y={296} width={116} height={3} fill="#E9B949" />
        {/* stethoscope */}
        <Path d="M131 214 Q122 246 140 258" stroke="#3B4A44" strokeWidth={3.5} fill="none" strokeLinecap="round" />
        <Path d="M169 214 Q178 246 160 258" stroke="#3B4A44" strokeWidth={3.5} fill="none" strokeLinecap="round" />
        <Circle cx={150} cy={262} r={7} fill="#8A9690" stroke="#3B4A44" strokeWidth={2} />
        <Rect x={176} y={240} width={22} height={7} rx={2} fill="#0B6B3A" />
        {/* neck, ears, face */}
        <Rect x={139} y={180} width={22} height={34} rx={8} fill="#C98A5E" />
        <Circle cx={113} cy={152} r={8} fill="#D59A6E" />
        <Circle cx={187} cy={152} r={8} fill="#D59A6E" />
        <Ellipse cx={150} cy={152} rx={36} ry={41} fill="#D9A27A" />
        <Path d="M131 140 Q137 135 143 139" stroke="#2B1F18" strokeWidth={3} fill="none" strokeLinecap="round" />
        <Path d="M157 139 Q163 135 169 140" stroke="#2B1F18" strokeWidth={3} fill="none" strokeLinecap="round" />
        <Ellipse cx={137} cy={150} rx={3.6} ry={4.2 * eye} fill="#2B1F18" />
        <Ellipse cx={163} cy={150} rx={3.6} ry={4.2 * eye} fill="#2B1F18" />
        <Path d="M150 152 Q147 162 151 164" stroke="#B57A52" strokeWidth={2.5} fill="none" strokeLinecap="round" />
        {/* moustache */}
        <Path d="M130 172 Q140 164 150 169 Q160 164 170 172 Q160 177 150 174 Q140 177 130 172 Z" fill="#2B1F18" />
        {mode === 'explain' ? (
          <Ellipse cx={150} cy={182} rx={8} ry={4.5 * talk} fill="#8C3B2E" />
        ) : (
          <Path d="M139 179 Q150 188 161 179" stroke="#8C3B2E" strokeWidth={3} fill="none" strokeLinecap="round" />
        )}
        {/* jamadani headscarf */}
        <Path d="M110 140 Q108 96 150 92 Q192 96 190 140 Q172 126 150 126 Q128 126 110 140 Z" fill="url(#jam)" stroke="#2A2A2A" strokeWidth={1.5} />
        <Path d="M108 138 Q150 118 192 138 Q192 146 186 146 Q150 130 114 146 Q108 146 108 138 Z" fill="url(#jam)" stroke="#2A2A2A" strokeWidth={1.5} />
        <G stroke="#2A2A2A" strokeWidth={2} strokeLinecap="round">
          <Path d="M114 146 L112 153" /><Path d="M120 143 L119 150" /><Path d="M180 143 L181 150" /><Path d="M186 146 L188 153" />
          <Path d="M190 136 L198 150" /><Path d="M192 132 L202 144" /><Path d="M193 140 L197 156" />
        </G>
        {/* right arm */}
        {mode === 'explain' ? (
          <G transform={`rotate(${explain} 204 226)`}>
            <Path d="M204 226 Q232 250 262 236" stroke="#E3E8E5" strokeWidth={30} strokeLinecap="round" fill="none" />
            <Path d="M204 226 Q232 250 262 236" stroke="#FFFFFF" strokeWidth={26} strokeLinecap="round" fill="none" />
            <Rect x={266} y={218} width={22} height={7} rx={3.5} fill="#D9A27A" transform="rotate(-20 266 221)" />
            <Rect x={268} y={225} width={24} height={7} rx={3.5} fill="#D9A27A" transform="rotate(-10 268 228)" />
            <Rect x={268} y={232} width={22} height={7} rx={3.5} fill="#D9A27A" />
            <Rect x={262} y={210} width={7} height={16} rx={3.5} fill="#D9A27A" transform="rotate(-30 265 218)" />
            <Rect x={258} y={220} width={18} height={22} rx={9} fill="#D9A27A" />
          </G>
        ) : (
          <G transform={`rotate(${wave} 204 224)`}>
            <Path d="M204 224 Q236 196 248 150" stroke="#E3E8E5" strokeWidth={30} strokeLinecap="round" fill="none" />
            <Path d="M204 224 Q236 196 248 150" stroke="#FFFFFF" strokeWidth={26} strokeLinecap="round" fill="none" />
            <Rect x={238} y={104} width={7} height={22} rx={3.5} fill="#D9A27A" />
            <Rect x={246} y={100} width={7} height={24} rx={3.5} fill="#D9A27A" />
            <Rect x={254} y={102} width={7} height={23} rx={3.5} fill="#D9A27A" />
            <Rect x={262} y={108} width={6.5} height={20} rx={3.25} fill="#D9A27A" />
            <Rect x={228} y={120} width={7} height={18} rx={3.5} fill="#D9A27A" transform="rotate(-35 231 129)" />
            <Rect x={236} y={116} width={32} height={28} rx={12} fill="#D9A27A" />
          </G>
        )}
      </G>
    </Svg>
  );
}
