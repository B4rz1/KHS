import { View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { colors, shadow } from './theme';

/** White panel with rounded corners and a soft shadow. `accent` adds a coloured bar on the start edge (for key information). */
export function Card({ style, level = 1, accent, ...rest }: ViewProps & { style?: StyleProp<ViewStyle>; level?: 1 | 2 | 3; accent?: string }) {
  return (
    <View
      {...rest}
      style={[
        { backgroundColor: colors.white, borderRadius: 14, padding: 20, borderWidth: 1, borderColor: colors.border2 },
        shadow(level),
        accent ? { borderStartWidth: 4, borderStartColor: accent } : null,
        style,
      ]}
    />
  );
}
