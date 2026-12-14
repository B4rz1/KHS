import { Platform, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, Icon, PressableScale, Text, type IconName } from '@/ui';

export interface TabItem {
  name: string;
  label: string;
  icon: IconName;
  badge?: number;
}

/** Lifts the bar off the page with a soft shadow above it. */
const LIFT = Platform.select<ViewStyle>({
  web: { boxShadow: '0 -1px 0 rgba(15,23,42,.05), 0 -10px 30px rgba(15,23,42,.08)' } as ViewStyle,
  default: { shadowColor: '#0F172A', shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: -6 }, elevation: 12 },
})!;

/**
 * Phone navigation, docked to the bottom edge: a white bar with rounded top corners that runs down under
 * the iPhone home indicator, so no blank band is left below it. The active tab gets a tinted pill behind
 * its icon.
 */
export function TabBar({ items, active, onPress }: { items: TabItem[]; active: string; onPress: (name: string) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[{ backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 6, paddingTop: 8, paddingBottom: insets.bottom > 0 ? Math.max(insets.bottom - 6, 10) : 10 }, LIFT]}>
      <View style={{ flexDirection: 'row', maxWidth: 640, width: '100%', alignSelf: 'center' }}>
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
