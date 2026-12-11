import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, Icon, PressableScale, shadow, Text, type IconName } from '@/ui';

export interface TabItem {
  name: string;
  label: string;
  icon: IconName;
  badge?: number;
}

/** Phone navigation: a floating white bar; the active tab gets a tinted pill behind its icon. */
export function TabBar({ items, active, onPress }: { items: TabItem[]; active: string; onPress: (name: string) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: colors.bgMid, paddingHorizontal: 8, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 10) }}>
      <View style={[{ flexDirection: 'row', maxWidth: 640, width: '100%', alignSelf: 'center', backgroundColor: colors.white, borderRadius: 24, paddingVertical: 6, paddingHorizontal: 4, borderWidth: 1, borderColor: 'rgba(15,23,42,0.06)' }, shadow(2)]}>
        {items.map((it) => {
          const on = it.name === active;
          return (
            <PressableScale key={it.name} onPress={() => onPress(it.name)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={it.badge ? `${it.label}, ${it.badge}` : it.label}
              style={{ flex: 1, minWidth: 0, alignItems: 'center', gap: 3, minHeight: 54, paddingHorizontal: 2, borderRadius: 18 }}>
              <View style={{ width: 48, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.primaryTint : 'transparent' }}>
                <Icon name={it.icon} color={on ? colors.primary : colors.muted} size={21} strokeWidth={on ? 2.4 : 1.9} />
                {it.badge ? (
                  <View style={{ position: 'absolute', top: -2, end: 6, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.emergency, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 2, borderColor: colors.white }}>
                    <Text variant="caption" weight={700} color={colors.white} align="center" style={{ fontSize: 10, lineHeight: 12 }}>{String(it.badge)}</Text>
                  </View>
                ) : null}
              </View>
              <Text variant="caption" weight={on ? 700 : 500} color={on ? colors.primaryDeeper : colors.muted} align="center" numberOfLines={1} style={{ fontSize: 10, lineHeight: 14, letterSpacing: -0.3, alignSelf: 'stretch' }}>{it.label}</Text>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}
