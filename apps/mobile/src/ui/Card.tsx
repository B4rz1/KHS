import { View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { colors, surface } from './theme';

/** White panel with large rounded corners and a soft layered shadow. `accent` adds a coloured strip along the top (for key information). */
export function Card({ style, level = 1, accent, ...rest }: ViewProps & { style?: StyleProp<ViewStyle>; level?: 1 | 2 | 3; accent?: string }) {
  return (
    <View
      {...rest}
      style={[
        surface(level),
        { padding: 22, overflow: 'hidden' },
        style,
      ]}
    >
      {accent ? <View pointerEvents="none" style={{ position: 'absolute', top: 0, start: 0, end: 0, height: 4, backgroundColor: accent }} /> : null}
      {rest.children}
    </View>
  );
}

/** Thin divider used inside cards. */
export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: 1, backgroundColor: colors.border2 }, style]} />;
}
