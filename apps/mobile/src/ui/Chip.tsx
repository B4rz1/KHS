import { View } from 'react-native';
import { Text } from './Text';
import { TONE } from './theme';

/** Small pill label with a coloured dot, e.g. a status. */
export function Chip({ label, tone = 'NEUTRAL' }: { label: string; tone?: string }) {
  const t = TONE[tone] ?? TONE.NEUTRAL!;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: t.bg, alignSelf: 'flex-start' }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.fg }} />
      <Text variant="caption" weight={600} color={t.fg}>
        {label}
      </Text>
    </View>
  );
}
