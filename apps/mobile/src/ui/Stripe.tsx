import { View } from 'react-native';
import { colors } from './theme';

/** Thin red, white and green stripe along the top of the apps. */
export function Stripe({ height = 6 }: { height?: number }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ height, flexDirection: 'column' }}>
      <View style={{ flex: 1, backgroundColor: colors.flagRed }} />
      <View style={{ flex: 1, backgroundColor: colors.flagWhite }} />
      <View style={{ flex: 1, backgroundColor: colors.flagGreen }} />
    </View>
  );
}
