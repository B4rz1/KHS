import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, Icon, PressableScale, Text, type IconName } from '@/ui';

export interface TabItem {
  name: string;
  label: string;
  icon: IconName;
  badge?: number;
}

/** Phone navigation: white bar, active tab in green with a bar above it. */
export function TabBar({ items, active, onPress }: { items: TabItem[]; active: string; onPress: (name: string) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.border, paddingBottom: Math.max(insets.bottom, 4) }}>
      <View style={{ flexDirection: 'row', maxWidth: 640, width: '100%', alignSelf: 'center' }}>
        {items.map((it) => {
          const on = it.name === active;
          return (
            <PressableScale key={it.name} onPress={() => onPress(it.name)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={it.badge ? `${it.label}, ${it.badge}` : it.label}
              style={{ flex: 1, minWidth: 0, alignItems: 'center', gap: 2, minHeight: 56, paddingTop: 8, paddingHorizontal: 2, borderTopWidth: 3, borderTopColor: on ? colors.primary : 'transparent' }}>
              <View>
                <Icon name={it.icon} color={on ? colors.primary : colors.muted} size={22} strokeWidth={on ? 2.3 : 1.8} />
                {it.badge ? (
                  <View style={{ position: 'absolute', top: -4, end: -10, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.emergency, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                    <Text variant="caption" weight={700} color={colors.white} align="center" style={{ fontSize: 11, lineHeight: 14 }}>{String(it.badge)}</Text>
                  </View>
                ) : null}
              </View>
              <Text variant="caption" weight={on ? 700 : 400} color={on ? colors.primaryDeeper : colors.muted} align="center" numberOfLines={1} style={{ fontSize: 11, alignSelf: 'stretch' }}>{it.label}</Text>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}
