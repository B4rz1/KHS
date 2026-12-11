import { LinearGradient } from 'expo-linear-gradient';
import { Text } from './Text';
import { colors } from './theme';

/** Round initials badge with a soft gradient. */
export function Avatar({ initials, size = 44, bg, fg = colors.white, gradient }: { initials: string; size?: number; bg?: string; fg?: string; gradient?: [string, string] }) {
  const g = gradient ?? (bg ? [bg, bg] : [colors.accent, colors.primary]);
  return (
    <LinearGradient colors={g as [string, string]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
      <Text variant="smallStrong" weight={700} color={fg} align="center" style={{ fontSize: size * 0.36, lineHeight: size * 0.46 }}>
        {initials}
      </Text>
    </LinearGradient>
  );
}
