import { Pressable, Switch, View } from 'react-native';
import { Card, colors, Icon, PressableScale, Text, type IconName } from '@/ui';

export function Tick({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <Pressable onPress={() => !disabled && onChange(!checked)} accessibilityRole="checkbox" accessibilityState={{ checked, disabled }} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', minHeight: 44 }}>
      <View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: checked ? colors.primary : colors.borderStrong, backgroundColor: checked ? colors.primary : colors.white, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
        {checked ? <Icon name="check" size={16} color={colors.white} strokeWidth={3} /> : null}
      </View>
      <Text style={{ flex: 1 }}>{label}</Text>
    </Pressable>
  );
}

export function Choice({ selected, onPress, title, subtitle, icon, right }: { selected: boolean; onPress: () => void; title: string; subtitle?: string; icon?: IconName; right?: React.ReactNode }) {
  return (
    <PressableScale onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: selected }}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderWidth: 2, borderColor: selected ? colors.primary : colors.border2, backgroundColor: selected ? '#F4FAF6' : colors.white }}>
        {icon ? (
          <View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: colors.primaryTint2, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={icon} color={colors.primary} />
          </View>
        ) : null}
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="title">{title}</Text>
          {subtitle ? <Text variant="small" color={colors.muted}>{subtitle}</Text> : null}
        </View>
        {right}
        <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: selected ? colors.primary : colors.borderStrong, alignItems: 'center', justifyContent: 'center' }}>
          {selected ? <View style={{ width: 11, height: 11, borderRadius: 6, backgroundColor: colors.primary }} /> : null}
        </View>
      </Card>
    </PressableScale>
  );
}

export function ToggleRow({ title, subtitle, value, onChange, locked, lockedLabel }: { title: string; subtitle?: string; value: boolean; onChange?: (v: boolean) => void; locked?: boolean; lockedLabel?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong">{title}</Text>
        {subtitle ? <Text variant="small" color={colors.muted}>{subtitle}</Text> : null}
      </View>
      {locked ? <Text variant="caption" color={colors.primary}>{lockedLabel}</Text> : null}
      <Switch value={value} onValueChange={onChange} disabled={locked} trackColor={{ true: colors.primary, false: '#C9D3CD' }} thumbColor={colors.white} accessibilityLabel={title} />
    </View>
  );
}

/** A tappable list row. */
export function Row({ title, subtitle, icon, onPress, right, danger }: { title: string; subtitle?: string; icon?: IconName; onPress?: () => void; right?: React.ReactNode; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 6 }}>
      {icon ? <Icon name={icon} color={danger ? colors.emergency : colors.primary} /> : null}
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong" color={danger ? colors.emergency : colors.text}>{title}</Text>
        {subtitle ? <Text variant="small" color={colors.muted}>{subtitle}</Text> : null}
      </View>
      {right ?? (onPress ? <Icon name="forward" size={18} color="#8A948F" /> : null)}
    </Pressable>
  );
}
