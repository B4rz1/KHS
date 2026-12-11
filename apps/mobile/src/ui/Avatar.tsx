import { View } from 'react-native';
import { Text } from './Text';
import { colors } from './theme';

export function Avatar({ initials, size = 44, bg, fg = colors.white }: { initials: string; size?: number; bg?: string; fg?: string; gradient?: [string, string] }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: bg ?? colors.primary }}>
      <Text variant="smallStrong" weight={700} color={fg} align="center" style={{ fontSize: size * 0.36, lineHeight: size * 0.46 }}>
        {initials}
      </Text>
    </View>
  );
}
