import { View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { colors, shadow } from './theme';

export function Card({ style, level = 1, ...rest }: ViewProps & { style?: StyleProp<ViewStyle>; level?: 1 | 2 | 3 }) {
  return <View {...rest} style={[{ backgroundColor: colors.white, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: colors.border2 }, shadow(level), style]} />;
}
