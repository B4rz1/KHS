import { ActivityIndicator, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from './theme';
import { PressableScale } from './Pressable';
import { Text } from './Text';
import type { ReactNode } from 'react';

type Kind = 'primary' | 'secondary' | 'danger' | 'ghost' | 'white';

/** Public-service buttons: solid, square-ish, with a darker bottom edge so they read as pressable. */
const KIND: Record<Kind, { bg: string; fg: string; border: string; edge: string }> = {
  primary: { bg: colors.primary, fg: colors.white, border: colors.primary, edge: colors.primaryDeeper },
  secondary: { bg: colors.white, fg: colors.primary, border: colors.primary, edge: colors.primary },
  danger: { bg: colors.emergency, fg: colors.white, border: colors.emergency, edge: colors.emergencyDark },
  ghost: { bg: 'transparent', fg: colors.link, border: 'transparent', edge: 'transparent' },
  white: { bg: colors.white, fg: colors.primary, border: colors.white, edge: '#C8D3CC' },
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
      style={[
        {
          minHeight: small ? 40 : 48,
          paddingHorizontal: ghost ? 4 : small ? 14 : 22,
          borderRadius: 6,
          backgroundColor: k.bg,
          borderWidth: ghost ? 0 : 2,
          borderColor: k.border,
          borderBottomWidth: ghost ? 0 : 4,
          borderBottomColor: k.edge,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 8,
          alignSelf: full ? 'stretch' : 'flex-start',
          opacity: off && !loading ? 0.5 : 1,
        },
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
