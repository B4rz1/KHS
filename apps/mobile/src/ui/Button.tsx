import { ActivityIndicator, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, shadow } from './theme';
import { PressableScale } from './Pressable';
import { Text } from './Text';
import type { ReactNode } from 'react';

type Kind = 'primary' | 'secondary' | 'danger' | 'ghost' | 'white' | 'sos';

/** Rounded buttons. Primary and danger glow softly in their colour; secondary is a white outlined button; ghost reads as a link. */
const KIND: Record<Kind, { bg: string; fg: string; border: string; edge: string }> = {
  primary: { bg: colors.primary, fg: colors.white, border: colors.primary, edge: colors.primaryDeeper },
  secondary: { bg: colors.white, fg: colors.text, border: colors.borderStrong, edge: colors.border },
  danger: { bg: colors.emergency, fg: colors.white, border: colors.emergency, edge: colors.emergencyDark },
  ghost: { bg: 'transparent', fg: colors.link, border: 'transparent', edge: 'transparent' },
  white: { bg: colors.white, fg: colors.primary, border: colors.white, edge: '#C8D3CC' },
  /** White button with red text, for use on red emergency panels. */
  sos: { bg: colors.white, fg: colors.emergencyDark, border: colors.white, edge: colors.white },
};

export function Button({
  title, onPress, kind = 'primary', disabled, loading, icon, style, full, small, accessibilityLabel,
}: {
  title: string;
  onPress?: () => void;
  kind?: Kind;
  disabled?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
  full?: boolean;
  small?: boolean;
  accessibilityLabel?: string;
}) {
  const k = KIND[kind];
  const off = disabled || loading;
  const ghost = kind === 'ghost';
  return (
    <PressableScale
      onPress={off ? undefined : onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!off }}
      hoverStyle={off ? undefined : kind === 'primary' ? { backgroundColor: colors.primaryDark } : kind === 'danger' ? { backgroundColor: colors.emergencyDark } : kind === 'secondary' ? { backgroundColor: '#F8FAFC', borderColor: colors.inputBorder } : kind === 'white' || kind === 'sos' ? { backgroundColor: '#F1F5F9' } : undefined}
      style={[
        {
          minHeight: small ? 40 : 48,
          paddingHorizontal: ghost ? 4 : small ? 14 : 22,
          borderRadius: small ? 10 : 12,
          backgroundColor: k.bg,
          borderWidth: ghost ? 0 : 1,
          borderColor: k.border,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 8,
          alignSelf: full ? 'stretch' : 'flex-start',
          opacity: off && !loading ? 0.5 : 1,
        },
        kind === 'primary' && !off ? shadow(1, '4,120,87') : kind === 'danger' && !off ? shadow(1, '220,38,38') : kind === 'secondary' ? shadow(1) : null,
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={k.fg} /> : icon ? <View>{icon}</View> : null}
      <Text variant={small ? 'smallStrong' : 'bodyStrong'} color={k.fg} align="center" style={ghost ? { textDecorationLine: 'underline' } : undefined}>
        {title}
      </Text>
    </PressableScale>
  );
}
