import { View } from 'react-native';
import { Text } from './Text';
import { colors } from './theme';
import { PressableScale } from './Pressable';

/** A headline number with a label, for dashboards. */
export function Stat({ label, value, hint, tone = 'default', onPress }: { label: string; value: string; hint?: string; tone?: 'default' | 'bad' | 'warn' | 'good'; onPress?: () => void }) {
  const accent = { default: colors.link, bad: colors.emergency, warn: '#ED8B00', good: colors.primary }[tone];
  const body = (
    <View style={{ flex: 1, minWidth: 150, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderTopWidth: 4, borderTopColor: accent, borderRadius: 8, padding: 14, gap: 2 }}>
      <Text variant="small" color={colors.muted}>{label}</Text>
      <Text variant="h1" color={tone === 'bad' ? colors.emergency : colors.text}>{value}</Text>
      {hint ? <Text variant="caption" color={colors.muted}>{hint}</Text> : null}
    </View>
  );
  return onPress ? <PressableScale onPress={onPress} accessibilityRole="button" style={{ flex: 1, minWidth: 150 }}>{body}</PressableScale> : body;
}

/** Wrapping row of Stat tiles. */
export function StatGrid({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{children}</View>;
}

/** Horizontal bar showing a share, e.g. bed occupancy. */
export function Meter({ value, max, color = colors.primary }: { value: number; max: number; color?: string }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <View style={{ height: 10, borderRadius: 5, backgroundColor: colors.neutralBg, overflow: 'hidden' }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max, now: value }}>
      <View style={{ width: `${pct}%`, height: '100%', backgroundColor: pct >= 90 ? colors.emergency : pct >= 75 ? '#ED8B00' : color }} />
    </View>
  );
}
