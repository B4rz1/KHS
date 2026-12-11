import { View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { colors, shadow } from './theme';
import { PressableScale } from './Pressable';

const TONES = {
  default: { fg: colors.link, bg: colors.infoBg },
  bad: { fg: colors.emergency, bg: colors.badBg },
  warn: { fg: '#B35C00', bg: colors.warnBg },
  good: { fg: colors.primary, bg: colors.primaryTint },
} as const;

/** A headline number with a label, for dashboards. */
export function Stat({ label, value, hint, tone = 'default', icon, onPress, children }: { label: string; value: string; hint?: string; tone?: keyof typeof TONES; icon?: IconName; onPress?: () => void; children?: React.ReactNode }) {
  const c = TONES[tone];
  const body = (
    <View style={[{ flex: 1, minWidth: 160, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border2, borderRadius: 14, padding: 16, gap: 6 }, shadow(1)]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {icon ? (
          <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={icon} color={c.fg} size={18} />
          </View>
        ) : <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.fg }} />}
        <Text variant="smallStrong" color={colors.muted} style={{ flex: 1 }}>{label}</Text>
      </View>
      <Text variant="display" color={tone === 'bad' ? colors.emergency : colors.text}>{value}</Text>
      {hint ? <Text variant="caption" color={colors.muted}>{hint}</Text> : null}
      {children}
    </View>
  );
  return onPress ? <PressableScale onPress={onPress} accessibilityRole="button" style={{ flex: 1, minWidth: 160 }}>{body}</PressableScale> : body;
}

/** Wrapping row of Stat tiles. */
export function StatGrid({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{children}</View>;
}

/** Horizontal bar showing a share, e.g. bed occupancy. */
export function Meter({ value, max, color = colors.primary, height = 10 }: { value: number; max: number; color?: string; height?: number }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: colors.neutralBg, overflow: 'hidden' }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max, now: value }}>
      <View style={{ width: `${pct}%`, height: '100%', borderRadius: height / 2, backgroundColor: pct >= 90 ? colors.emergency : pct >= 75 ? '#ED8B00' : color }} />
    </View>
  );
}
