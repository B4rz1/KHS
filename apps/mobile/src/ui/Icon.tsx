import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useLang } from '@/lib/i18n';
import { colors } from './theme';

/** Simple stroke icons (24x24), drawn for KHS. Direction icons flip in right-to-left languages. */
export type IconName =
  | 'home' | 'calendar' | 'pill' | 'message' | 'record' | 'back' | 'forward' | 'user' | 'globe' | 'card' | 'shield'
  | 'logout' | 'plus' | 'search' | 'phone' | 'video' | 'check' | 'close' | 'flask' | 'syringe' | 'heart' | 'doc'
  | 'pin' | 'clock' | 'alert' | 'lock' | 'family' | 'qr' | 'medkit' | 'send' | 'scan' | 'layers' | 'ruler' | 'zoomIn' | 'zoomOut' | 'stethoscope'
  | 'bed' | 'ambulance' | 'chart' | 'building' | 'users' | 'box' | 'activity' | 'xray' | 'drop' | 'bell' | 'sparkle' | 'grid' | 'info';

const FLIP: IconName[] = ['back', 'forward', 'send', 'logout'];

export function Icon({ name, size = 22, color = colors.text, strokeWidth = 2 }: { name: IconName; size?: number; color?: string; strokeWidth?: number }) {
  const { rtl } = useLang();
  const p = { stroke: color, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  const flip = rtl && FLIP.includes(name) ? [{ scaleX: -1 }] : undefined;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={flip ? { transform: flip } : undefined} accessibilityElementsHidden>
      {name === 'info' && (<><Circle {...p} cx={12} cy={12} r={9} /><Path {...p} d="M12 11v6M12 7.5h.01" /></>)}
      {name === 'drop' && <Path {...p} d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" />}
      {name === 'bell' && (<><Path {...p} d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><Path {...p} d="M10 20.5a2 2 0 0 0 4 0" /></>)}
      {name === 'sparkle' && <Path {...p} d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" />}
      {name === 'grid' && (<><Rect {...p} x={3.5} y={3.5} width={7} height={7} rx={2} /><Rect {...p} x={13.5} y={3.5} width={7} height={7} rx={2} /><Rect {...p} x={3.5} y={13.5} width={7} height={7} rx={2} /><Rect {...p} x={13.5} y={13.5} width={7} height={7} rx={2} /></>)}
      {name === 'bed' && (<><Path {...p} d="M3 18V6M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5" /><Circle {...p} cx={7} cy={11} r={2} /></>)}
      {name === 'ambulance' && (<><Path {...p} d="M2 16V7h11v9M13 10h4l4 4v2h-8" /><Circle {...p} cx={6.5} cy={17.5} r={1.8} /><Circle {...p} cx={17} cy={17.5} r={1.8} /><Path {...p} d="M7.5 9v4M5.5 11h4" /></>)}
      {name === 'chart' && (<><Path {...p} d="M4 20V4M4 20h16" /><Path {...p} d="M8 16v-4M12 16V8M16 16v-6" /></>)}
      {name === 'building' && (<><Rect {...p} x={4} y={3} width={16} height={18} rx={1} /><Path {...p} d="M9 21v-4h6v4M8 7h2M14 7h2M8 11h2M14 11h2" /></>)}
      {name === 'users' && (<><Circle {...p} cx={9} cy={8} r={3.5} /><Path {...p} d="M2.5 20a6.5 6.5 0 0 1 13 0" /><Path {...p} d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6" /></>)}
      {name === 'box' && (<><Path {...p} d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z" /><Path {...p} d="M3 7.5 12 12l9-4.5M12 12v9" /></>)}
      {name === 'activity' && <Path {...p} d="M3 12h4l3-8 4 16 3-8h4" />}
      {name === 'xray' && (<><Rect {...p} x={3} y={3} width={18} height={18} rx={2} /><Path {...p} d="M12 6v12M8 8.5c2 1 6 1 8 0M7.5 12c2.5 1 6.5 1 9 0M8 15.5c2 1 6 1 8 0" /></>)}
      {name === 'home' && (<><Path {...p} d="M3 10.5 12 3l9 7.5" /><Path {...p} d="M5 9.5V21h14V9.5" /><Path {...p} d="M10 21v-6h4v6" /></>)}
      {name === 'calendar' && (<><Rect {...p} x={3} y={5} width={18} height={16} rx={2} /><Path {...p} d="M3 10h18M8 3v4M16 3v4" /></>)}
      {name === 'pill' && (<><Rect {...p} x={2.5} y={8.5} width={19} height={7} rx={3.5} transform="rotate(-45 12 12)" /><Path {...p} d="M8.5 8.5l7 7" /></>)}
      {name === 'message' && <Path {...p} d="M4 5h16v11H8l-4 4z" />}
      {name === 'record' && (<><Path {...p} d="M6 3h9l4 4v14H6z" /><Path {...p} d="M15 3v4h4M9 12h6M9 16h6" /></>)}
      {name === 'back' && <Path {...p} d="M15 5l-7 7 7 7" />}
      {name === 'forward' && <Path {...p} d="M9 5l7 7-7 7" />}
      {name === 'user' && (<><Circle {...p} cx={12} cy={8} r={4} /><Path {...p} d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>)}
      {name === 'globe' && (<><Circle {...p} cx={12} cy={12} r={9} /><Path {...p} d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>)}
      {name === 'card' && (<><Rect {...p} x={2.5} y={5} width={19} height={14} rx={2} /><Path {...p} d="M2.5 10h19M6 15h4" /></>)}
      {name === 'shield' && (<><Path {...p} d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><Path {...p} d="M9 12l2 2 4-4" /></>)}
      {name === 'logout' && (<><Path {...p} d="M15 4h4v16h-4" /><Path {...p} d="M10 8l-4 4 4 4M6 12h10" /></>)}
      {name === 'plus' && <Path {...p} d="M12 5v14M5 12h14" />}
      {name === 'search' && (<><Circle {...p} cx={11} cy={11} r={7} /><Path {...p} d="M20 20l-4-4" /></>)}
      {name === 'phone' && <Path {...p} d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />}
      {name === 'video' && (<><Rect {...p} x={3} y={6} width={13} height={12} rx={2} /><Path {...p} d="M16 10l5-3v10l-5-3" /></>)}
      {name === 'check' && <Path {...p} d="M5 12.5l4.5 4.5L19 7.5" />}
      {name === 'close' && <Path {...p} d="M6 6l12 12M18 6L6 18" />}
      {name === 'flask' && (<><Path {...p} d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3" /><Path {...p} d="M7.5 15h9" /></>)}
      {name === 'syringe' && (<><Path {...p} d="M18 2l4 4M20 4l-9 9M8 10l6 6M14 7l3 3" /><Path {...p} d="M11 13l-6 6-2 2M7 17l-2-2" /></>)}
      {name === 'heart' && <Path {...p} d="M12 20s-7-4.5-9-9.5C1.5 6.5 5 3.5 8 4.5c1.7.6 3 2 4 3.5 1-1.5 2.3-2.9 4-3.5 3-1 6.5 2 5 6-2 5-9 9.5-9 9.5z" />}
      {name === 'doc' && (<><Path {...p} d="M7 3h7l5 5v13H7z" /><Path {...p} d="M14 3v5h5" /></>)}
      {name === 'pin' && (<><Path {...p} d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11z" /><Circle {...p} cx={12} cy={10} r={2.5} /></>)}
      {name === 'clock' && (<><Circle {...p} cx={12} cy={12} r={9} /><Path {...p} d="M12 7v5l3 2" /></>)}
      {name === 'alert' && (<><Path {...p} d="M12 3l10 18H2z" /><Path {...p} d="M12 10v5M12 18h.01" /></>)}
      {name === 'lock' && (<><Rect {...p} x={5} y={10} width={14} height={11} rx={2} /><Path {...p} d="M8 10V7a4 4 0 0 1 8 0v3" /></>)}
      {name === 'family' && (<><Circle {...p} cx={9} cy={8} r={3.5} /><Circle {...p} cx={17} cy={10} r={2.5} /><Path {...p} d="M3 20c.8-3.5 3-5.5 6-5.5s5.2 2 6 5.5M15 15.5c2.5-.5 5 1 6 4.5" /></>)}
      {name === 'qr' && (<><Rect {...p} x={3} y={3} width={7} height={7} /><Rect {...p} x={14} y={3} width={7} height={7} /><Rect {...p} x={3} y={14} width={7} height={7} /><Path {...p} d="M14 14h3v3M21 14v7h-7" /></>)}
      {name === 'medkit' && (<><Rect {...p} x={3} y={5} width={18} height={14} rx={2} /><Path {...p} d="M12 8.5v7M8.5 12h7" /></>)}
      {name === 'send' && <Path {...p} d="M4 12l16-8-6 16-2-7z" />}
      {name === 'scan' && (<><Path {...p} d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4" /><Path {...p} d="M4 12h16" /></>)}
      {name === 'layers' && (<><Path {...p} d="M12 3l9 5-9 5-9-5z" /><Path {...p} d="M3 13l9 5 9-5" /></>)}
      {name === 'ruler' && (<><Rect {...p} x={2} y={8} width={20} height={8} rx={1} transform="rotate(-30 12 12)" /><Path {...p} d="M8 12.5l1 1.7M11 10.8l1 1.7M14 9l1 1.7" /></>)}
      {name === 'zoomIn' && (<><Circle {...p} cx={11} cy={11} r={7} /><Path {...p} d="M20 20l-4-4M8 11h6M11 8v6" /></>)}
      {name === 'zoomOut' && (<><Circle {...p} cx={11} cy={11} r={7} /><Path {...p} d="M20 20l-4-4M8 11h6" /></>)}
      {name === 'stethoscope' && (<><Path {...p} d="M6 3v6a5 5 0 0 0 10 0V3" /><Path {...p} d="M11 14v2a5 5 0 0 0 10 0v-2" /><Circle {...p} cx={21} cy={12} r={2} /></>)}
    </Svg>
  );
}
