import { ScrollView, View } from 'react-native';
import { PressableScale } from './Pressable';
import { Text } from './Text';
import { colors } from './theme';

/** Underlined tabs for switching between lists (e.g. To prepare / Ready / Collected), with counts. */
export function StatusTabs<K extends string>({ options, value, onChange }: { options: { key: K; label: string; count?: number; alert?: boolean }[]; value: K; onChange: (k: K) => void }) {
  return (
    <View style={{ borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4 }}>
        {options.map((o) => {
          const on = o.key === value;
          return (
            <PressableScale key={o.key} onPress={() => onChange(o.key)} accessibilityRole="tab" accessibilityState={{ selected: on }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingHorizontal: 14, borderBottomWidth: 4, borderBottomColor: on ? colors.primary : 'transparent', marginBottom: -1 }}>
              <Text variant={on ? 'bodyStrong' : 'body'} color={on ? colors.text : colors.link}>{o.label}</Text>
              {o.count !== undefined ? (
                <View style={{ minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: o.alert ? colors.emergency : on ? colors.primary : colors.neutralBg }}>
                  <Text variant="caption" weight={700} color={o.alert || on ? colors.white : colors.text} align="center">{String(o.count)}</Text>
                </View>
              ) : null}
            </PressableScale>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** Small coloured label, e.g. "Urgent". */
export function Tag({ label, tone = 'NEUTRAL' }: { label: string; tone?: 'OK' | 'WARN' | 'BAD' | 'NEUTRAL' | 'INFO' }) {
  const c = { OK: [colors.okBg, colors.okFg], WARN: [colors.warnBg, colors.warnFg], BAD: [colors.emergency, colors.white], NEUTRAL: [colors.neutralBg, colors.neutralFg], INFO: [colors.infoBg, colors.infoFg] }[tone];
  return (
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, backgroundColor: c[0] }}>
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
              style={{ minHeight: 44, paddingHorizontal: 14, paddingVertical: 8, justifyContent: 'center', borderRadius: 6, borderWidth: 2, borderColor: on ? colors.primary : colors.inputBorder, backgroundColor: on ? colors.primaryTint : colors.white }}>
              <Text variant={on ? 'bodyStrong' : 'body'}>{o.label}</Text>
              {o.hint ? <Text variant="caption" color={colors.muted}>{o.hint}</Text> : null}
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}
