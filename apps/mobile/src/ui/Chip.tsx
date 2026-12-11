import { View } from 'react-native';
import { Text } from './Text';
import { TONE } from './theme';

export function Chip({ label, tone = 'NEUTRAL' }: { label: string; tone?: string }) {
  const t = TONE[tone] ?? TONE.NEUTRAL!;
  return (
    <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, backgroundColor: t.bg, alignSelf: 'flex-start' }}>
      <Text variant="caption" weight={600} color={t.fg}>
        {label}
      </Text>
    </View>
  );
}
