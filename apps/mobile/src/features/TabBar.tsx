import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, Icon, PressableScale, shadow, Text, type IconName } from '@/ui';

export interface TabItem {
  name: string;
  label: string;
  icon: IconName;
  badge?: number;
}

/** Bottom tabs: the selected tab is highlighted with a pill. */
export function TabBar({ items, active, onPress }: { items: TabItem[]; active: string; onPress: (name: string) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[{ backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.border2, paddingBottom: Math.max(insets.bottom, 8), paddingTop: 8 }, shadow(1)]}>
      <View style={{ flexDirection: 'row', maxWidth: 640, width: '100%', alignSelf: 'center' }}>
        {items.map((it) => {
          const on = it.name === active;
          return (
            <PressableScale key={it.name} onPress={() => onPress(it.name)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={it.badge ? `${it.label}, ${it.badge}` : it.label} style={{ flex: 1, minWidth: 0, alignItems: 'center', gap: 3, minHeight: 52, paddingHorizontal: 2 }}>
              <View style={{ paddingHorizontal: 14, paddingVertical: 5, borderRadius: 16, backgroundColor: on ? colors.primaryTint : 'transparent' }}>
                <Icon name={it.icon} color={on ? colors.primary : colors.muted} size={22} strokeWidth={on ? 2.3 : 2} />
                {it.badge ? (
                  <View style={{ position: 'absolute', top: 0, end: 8, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.emergency, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                    <Text variant="caption" weight={700} color={colors.white} align="center" style={{ fontSize: 11, lineHeight: 14 }}>{String(it.badge)}</Text>
                  </View>
                ) : null}
              </View>
              <Text variant="caption" weight={on ? 700 : 500} color={on ? colors.primary : colors.muted} align="center" numberOfLines={1} style={{ fontSize: 10.5, alignSelf: 'stretch' }}>{it.label}</Text>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}
