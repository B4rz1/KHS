import { View } from 'react-native';
import { type IconName } from './Icon';
import { IconTile } from './IconTile';
import { Text } from './Text';
import { colors, FONT, surface, type Hue } from './theme';
import { PressableScale } from './Pressable';

const TONES: Record<string, { hue?: Hue; value: string }> = {
  default: { value: colors.text },
  bad: { hue: 'rose', value: colors.emergency },
  warn: { hue: 'amber', value: colors.text },
  good: { hue: 'emerald', value: colors.text },
};

/** A headline number with a label, for dashboards. The icon tile carries the colour; the number stays dark (red when bad). */
export function Stat({ label, value, hint, tone = 'default', icon, onPress, children }: { label: string; value: string; hint?: string; tone?: 'default' | 'bad' | 'warn' | 'good'; icon?: IconName; onPress?: () => void; children?: React.ReactNode }) {
  const c = TONES[tone]!;
  const body = (
    <View style={[surface(1), { flex: 1, minWidth: 170, padding: 18, gap: 10 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {icon ? <IconTile name={icon} size={38} hue={c.hue} /> : <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: tone === 'bad' ? colors.emergency : colors.accent }} />}
        <Text variant="smallStrong" color={colors.muted} style={{ flex: 1 }} numberOfLines={2}>{label}</Text>
      </View>
      <Text variant="display" color={c.value} style={{ fontFamily: FONT.display[800], fontSize: 32, lineHeight: 38 }}>{value}</Text>
      {hint ? <Text variant="caption" color={colors.muted}>{hint}</Text> : null}
      {children}
    </View>
  );
  return onPress ? <PressableScale onPress={onPress} accessibilityRole="button" lift style={{ flex: 1, minWidth: 170, borderRadius: 20 }}>{body}</PressableScale> : body;
}

/** Wrapping row of Stat tiles. */
export function StatGrid({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>{children}</View>;
}

/** Horizontal bar showing a share, e.g. bed occupancy. */
export function Meter({ value, max, color = colors.primary, height = 10 }: { value: number; max: number; color?: string; height?: number }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: colors.neutralBg, overflow: 'hidden' }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max, now: value }}>
      <View style={{ width: `${pct}%`, height: '100%', borderRadius: height / 2, backgroundColor: pct >= 90 ? colors.emergency : pct >= 75 ? '#F59E0B' : color }} />
    </View>
  );
}
