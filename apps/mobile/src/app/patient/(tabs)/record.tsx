import { router } from 'expo-router';
import { View } from 'react-native';
import { useLang, useT } from '@/lib/i18n';
import { useRecord } from '@/lib/queries';
import { Button, Card, colors, ErrorView, FadeUp, Icon, Loading, PressableScale, Screen, Text, type IconName } from '@/ui';

export const SECTION_ICON: Record<string, IconName> = {
  visits: 'calendar', pmh: 'heart', psh: 'medkit', dh: 'pill', allergies: 'alert', sh: 'user', fh: 'family',
  labs: 'flask', inv: 'stethoscope', img: 'scan', vax: 'syringe', docs: 'doc', notes: 'doc',
};

/** The whole health record, one section per row. */
export default function Record() {
  const t = useT();
  const { tc, d } = useLang();
  const q = useRecord();
  return (
    <Screen title={t('record.title')} subtitle={t('record.intro')} refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      <Button title={t('record.showCard')} kind="secondary" full icon={<Icon name="qr" color={colors.primary} size={18} />} onPress={() => router.push('/patient/emergency-card')} />
      {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
      {q.data?.map((s, i) => (
        <FadeUp key={s.id} index={i}>
          <PressableScale onPress={() => router.push(`/patient/record/${s.id}`)} accessibilityRole="button" accessibilityLabel={tc(s.label)}>
            <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={SECTION_ICON[s.id] ?? 'doc'} color={colors.primary} size={20} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong">{tc(s.label)}</Text>
                <Text variant="small" color={colors.muted}>{tc(s.hint)}</Text>
              </View>
              <Text variant="smallStrong" color={colors.muted}>{d(String(s.count))}</Text>
              <Icon name="forward" color={colors.muted} size={18} />
            </Card>
          </PressableScale>
        </FadeUp>
      ))}
      <Button title={t('record.accessLog')} kind="ghost" onPress={() => router.push('/patient/record/access-log')} />
    </Screen>
  );
}
