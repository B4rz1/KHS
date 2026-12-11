import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';
import { Text } from './Text';
import { colors } from './theme';

export function Avatar({ initials, size = 44, bg, fg = colors.white, gradient }: { initials: string; size?: number; bg?: string; fg?: string; gradient?: [string, string] }) {
  const inner = (
    <Text variant="smallStrong" weight={700} color={fg} align="center" style={{ fontSize: size * 0.34, lineHeight: size * 0.42 }}>
      {initials}
    </Text>
  );
  const style = { width: size, height: size, borderRadius: size / 2, alignItems: 'center' as const, justifyContent: 'center' as const };
  if (gradient) return <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={style}>{inner}</LinearGradient>;
  return <View style={[style, { backgroundColor: bg ?? colors.primary }]}>{inner}</View>;
}
