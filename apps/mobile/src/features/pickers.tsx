import { Pressable, View } from 'react-native';
import { OCCUPATIONS, SUBSCRIPTION } from '@khs/shared';
import { useLang, useT } from '@/lib/i18n';
import { Card, colors, PressableScale, Text } from '@/ui';

export function OccupationPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const t = useT();
  const { tc } = useLang();
  return (
    <View style={{ gap: 6 }}>
      <Text variant="smallStrong" color={colors.textSoft}>{t('profile.occupation')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {OCCUPATIONS.map((o) => (
          <Pressable key={o} onPress={() => onChange(o)} accessibilityRole="radio" accessibilityState={{ checked: value === o }}
            style={{ paddingHorizontal: 12, minHeight: 38, justifyContent: 'center', borderRadius: 19, borderWidth: 1.5, borderColor: value === o ? colors.primary : colors.border, backgroundColor: value === o ? colors.primaryTint : colors.white }}>
            <Text variant="smallStrong" color={value === o ? colors.primaryDeeper : colors.text}>{tc(o)}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function PlanPicker({ plan, onChange }: { plan: 'MONTHLY' | 'YEARLY'; onChange: (p: 'MONTHLY' | 'YEARLY') => void }) {
  const t = useT();
  const { iqd } = useLang();
  const opt = (p: 'MONTHLY' | 'YEARLY') => {
    const on = plan === p;
    return (
      <PressableScale key={p} onPress={() => onChange(p)} accessibilityRole="radio" accessibilityState={{ checked: on }} style={{ flex: 1 }}>
        <Card style={{ gap: 4, borderWidth: 2, borderColor: on ? colors.primary : colors.border2, backgroundColor: on ? '#F4FAF6' : colors.white }}>
          {p === 'YEARLY' ? <Text variant="caption" weight={700} color={colors.goldFg}>{t('subscription.save')}</Text> : <Text variant="caption"> </Text>}
          <Text variant="h3">{p === 'YEARLY' ? t('subscription.yearly') : t('subscription.monthly')}</Text>
          <Text variant="bodyStrong" color={colors.primary}>{iqd(p === 'YEARLY' ? SUBSCRIPTION.yearlyIQD : SUBSCRIPTION.monthlyIQD)}</Text>
          <Text variant="small" color={colors.muted}>{p === 'YEARLY' ? t('subscription.yearlyNote') : t('subscription.monthlyNote')}</Text>
        </Card>
      </PressableScale>
    );
  };
  return <View style={{ flexDirection: 'row', gap: 10 }}>{opt('MONTHLY')}{opt('YEARLY')}</View>;
}
