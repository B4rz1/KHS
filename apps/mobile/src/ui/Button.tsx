import { ActivityIndicator, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from './theme';
import { PressableScale } from './Pressable';
import { Text } from './Text';
import type { ReactNode } from 'react';

type Kind = 'primary' | 'secondary' | 'danger' | 'ghost' | 'white';

const KIND: Record<Kind, { bg: string; fg: string; border: string }> = {
  primary: { bg: colors.primary, fg: colors.white, border: colors.primary },
  secondary: { bg: colors.white, fg: colors.text, border: colors.borderStrong },
  danger: { bg: colors.emergency, fg: colors.white, border: colors.emergency },
  ghost: { bg: 'transparent', fg: colors.primary, border: 'transparent' },
  white: { bg: colors.white, fg: colors.primary, border: colors.white },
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
  return (
    <PressableScale
      onPress={off ? undefined : onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!off }}
      style={[
        {
          minHeight: small ? 38 : 50,
          paddingHorizontal: small ? 14 : 20,
          borderRadius: 999,
          backgroundColor: off && kind === 'primary' ? '#9DB8A9' : k.bg,
          borderWidth: 1.5,
          borderColor: off && kind === 'primary' ? '#9DB8A9' : k.border,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 8,
          alignSelf: full ? 'stretch' : 'flex-start',
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={k.fg} /> : icon ? <View>{icon}</View> : null}
      <Text variant={small ? 'smallStrong' : 'bodyStrong'} color={k.fg} align="center">
        {title}
      </Text>
    </PressableScale>
  );
}
