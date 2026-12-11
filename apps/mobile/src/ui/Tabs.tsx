import { ScrollView, View } from 'react-native';
import { PressableScale } from './Pressable';
import { Text } from './Text';
import { colors, shadow } from './theme';

/** Segmented tabs for switching between lists (e.g. To prepare / Ready / Collected), with counts. */
export function StatusTabs<K extends string>({ options, value, onChange }: { options: { key: K; label: string; count?: number; alert?: boolean }[]; value: K; onChange: (k: K) => void }) {
  return (
    <View style={{ alignSelf: 'stretch' }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ flexDirection: 'row', gap: 4, padding: 4, borderRadius: 14, backgroundColor: '#E8EDF3' }} accessibilityRole="tablist">
          {options.map((o) => {
            const on = o.key === value;
            return (
              <PressableScale key={o.key} onPress={() => onChange(o.key)} accessibilityRole="tab" accessibilityState={{ selected: on }}
                hoverStyle={on ? undefined : { backgroundColor: 'rgba(255,255,255,0.6)' }}
                style={[{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 42, paddingHorizontal: 16, borderRadius: 10, backgroundColor: on ? colors.white : 'transparent' }, on ? shadow(1) : null]}>
                <Text variant="smallStrong" weight={on ? 700 : 600} color={on ? colors.text : colors.muted}>{o.label}</Text>
                {o.count !== undefined ? (
                  <View style={{ minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: o.alert ? colors.emergency : on ? colors.primary : 'rgba(15,23,42,0.08)' }}>
                    <Text variant="caption" weight={700} color={o.alert || on ? colors.white : colors.textSoft} align="center" style={{ fontSize: 12, lineHeight: 16 }}>{String(o.count)}</Text>
                  </View>
                ) : null}
              </PressableScale>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

/** Small coloured label, e.g. "Urgent". */
export function Tag({ label, tone = 'NEUTRAL' }: { label: string; tone?: 'OK' | 'WARN' | 'BAD' | 'NEUTRAL' | 'INFO' }) {
  const c = { OK: [colors.okBg, colors.okFg], WARN: [colors.warnBg, colors.warnFg], BAD: [colors.emergency, colors.white], NEUTRAL: [colors.neutralBg, colors.neutralFg], INFO: [colors.infoBg, colors.infoFg] }[tone];
  return (
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: c[0] }}>
      <Text variant="caption" weight={700} color={c[1]}>{label}</Text>
    </View>
  );
}

/** Single-choice options shown as bordered boxes (radio group). */
export function Choice<K extends string>({ label, options, value, onChange }: { label?: string; options: { key: K; label: string; hint?: string }[]; value: K | null; onChange: (k: K) => void }) {
  return (
    <View style={{ gap: 8 }} accessibilityRole="radiogroup">
      {label ? <Text variant="bodyStrong">{label}</Text> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((o) => {
          const on = o.key === value;
          return (
            <PressableScale key={o.key} onPress={() => onChange(o.key)} accessibilityRole="radio" accessibilityState={{ checked: on }}
              hoverStyle={on ? undefined : { borderColor: colors.primary }}
              style={{ minHeight: 46, paddingHorizontal: 16, paddingVertical: 9, justifyContent: 'center', borderRadius: 12, borderWidth: on ? 2 : 1, borderColor: on ? colors.primary : colors.borderStrong, backgroundColor: on ? colors.primaryTint2 : colors.white }}>
              <Text variant={on ? 'bodyStrong' : 'body'}>{o.label}</Text>
              {o.hint ? <Text variant="caption" color={colors.muted}>{o.hint}</Text> : null}
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}
