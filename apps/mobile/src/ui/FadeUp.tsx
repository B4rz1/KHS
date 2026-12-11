import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

/** Layout wrapper. Screens appear immediately: no decorative entrance animation. */
export function FadeUp({ children, style }: { children: ReactNode; index?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={style}>{children}</View>;
}
