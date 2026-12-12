import { router } from 'expo-router';
import { View } from 'react-native';
import { useLang, useT } from '@/lib/i18n';
import { useRecord } from '@/lib/queries';
import { Button, colors, ErrorView, FadeUp, Icon, IconTile, Loading, PressableScale, Screen, surface, Text, useLayout, type IconName } from '@/ui';

export const SECTION_ICON: Record<string, IconName> = {
  visits: 'calendar', pmh: 'heart', psh: 'medkit', dh: 'pill', allergies: 'alert', sh: 'user', fh: 'family',
  labs: 'flask', inv: 'stethoscope', img: 'scan', vax: 'syringe', docs: 'doc', notes: 'doc',
};

/** The whole health record, one section per row. */
export default function Record() {
  const t = useT();
  const { tc, d } = useLang();
  const q = useRecord();
  const { wide } = useLayout();
  return (
    <Screen maxWidth={wide ? 1000 : undefined} title={t('record.title')} subtitle={t('record.intro')} refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      <Button title={t('record.showCard')} kind="secondary" full icon={<Icon name="qr" color={colors.primary} size={18} />} onPress={() => router.push('/patient/emergency-card')} />
      {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {q.data?.map((s, i) => (
          <FadeUp key={s.id} index={i} style={{ flexBasis: wide ? '48%' : '100%', flexGrow: 1 }}>
            <PressableScale onPress={() => router.push(`/patient/record/${s.id}`)} accessibilityRole="button" accessibilityLabel={`${tc(s.label)}, ${s.count}`} lift
              style={[surface(1), { flexDirection: 'row', gap: 14, alignItems: 'center', padding: 16 }]}>
              <IconTile name={SECTION_ICON[s.id] ?? 'doc'} size={46} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="bodyStrong">{tc(s.label)}</Text>
                <Text variant="small" color={colors.muted} numberOfLines={2}>{tc(s.hint)}</Text>
              </View>
              <View style={{ minWidth: 30, height: 26, paddingHorizontal: 8, borderRadius: 13, backgroundColor: s.count ? colors.primaryTint : colors.neutralBg, alignItems: 'center', justifyContent: 'center' }}>
                <Text variant="caption" weight={700} color={s.count ? colors.primary : colors.muted}>{d(String(s.count))}</Text>
              </View>
              <Icon name="forward" color={colors.muted} size={18} />
            </PressableScale>
          </FadeUp>
        ))}
      </View>
      <Button title={t('record.accessLog')} kind="ghost" onPress={() => router.push('/patient/record/access-log')} />
    </Screen>
  );
}
