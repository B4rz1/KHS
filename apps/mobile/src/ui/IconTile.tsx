import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { hues, ICON_HUE, type Hue } from './theme';

/**
 * A rounded square with a colour gradient and a white icon. Each icon has its own colour
 * (calendar blue, medicines violet, tests amber, ...) so people learn to find things by colour as well as by word.
 * `soft` gives a pale tile with a coloured icon, for dense lists.
 */
export function IconTile({ name, size = 44, hue, soft }: { name: IconName; size?: number; hue?: Hue; soft?: boolean }) {
  const h = hues[hue ?? ICON_HUE[name] ?? 'emerald'];
  const radius = Math.round(size * 0.3);
  if (soft) {
    return (
      <View style={{ width: size, height: size, borderRadius: radius, backgroundColor: `${h[0]}1F`, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={name} color={h[1]} size={Math.round(size * 0.5)} />
      </View>
    );
  }
  return (
    <LinearGradient colors={[h[0], h[1]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={{ width: size, height: size, borderRadius: radius, alignItems: 'center', justifyContent: 'center', boxShadow: `0 6px 14px ${h[1]}40` } as object}>
      <Icon name={name} color="#FFFFFF" size={Math.round(size * 0.5)} strokeWidth={2.1} />
    </LinearGradient>
  );
}
