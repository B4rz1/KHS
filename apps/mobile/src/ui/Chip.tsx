import { View } from 'react-native';
import { Text } from './Text';
import { TONE } from './theme';

export function Chip({ label, tone = 'NEUTRAL' }: { label: string; tone?: string }) {
  const t = TONE[tone] ?? TONE.NEUTRAL!;
  return (
    <View style={{ paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, backgroundColor: t.bg, alignSelf: 'flex-start' }}>
      <Text variant="caption" weight={600} color={t.fg}>
        {label}
      </Text>
    </View>
  );
}
