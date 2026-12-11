import { View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { colors } from './theme';

/** White panel with a thin border. `accent` adds a coloured bar on the start edge (for key information). */
export function Card({ style, level = 1, accent, ...rest }: ViewProps & { style?: StyleProp<ViewStyle>; level?: 1 | 2 | 3; accent?: string }) {
  void level;
  return (
    <View
      {...rest}
      style={[
        { backgroundColor: colors.white, borderRadius: 8, padding: 20, borderWidth: 1, borderColor: colors.border },
        accent ? { borderStartWidth: 5, borderStartColor: accent } : null,
        style,
      ]}
    />
  );
}
