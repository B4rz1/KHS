import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { api } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { useRecord } from '@/lib/queries';
import { Button, Card, Chip, colors, ErrorView, FadeUp, Loading, Screen, SectionTitle, Text } from '@/ui';

/** One section of the record, or (for "access-log") who has opened it. */
export default function RecordSection() {
  const { section } = useLocalSearchParams<{ section: string }>();
  if (section === 'access-log') return <AccessLog />;
  return <Section id={section} />;
}

function Section({ id }: { id: string }) {
  const t = useT();
  const { tc } = useLang();
  const q = useRecord();
  const s = q.data?.find((x) => x.id === id);
  return (
    <Screen back title={s ? tc(s.label) : t('record.title')} subtitle={s ? tc(s.hint) : undefined}>
      {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
      {s && s.items.length === 0 ? <Text color={colors.muted}>{t('record.empty')}</Text> : null}
      {s?.items.map((it, i) =>
        it.heading ? (
          <SectionTitle key={`h${i}`}>{tc(it.heading)}</SectionTitle>
        ) : (
          <FadeUp key={it.id} index={i}>
            <Card style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
                <Text variant="bodyStrong" style={{ flex: 1 }}>{tc(it.title)}</Text>
                {it.chip ? <Chip label={tc(it.chip)} tone={it.tone} /> : null}
              </View>
              {it.meta ? <Text variant="small" color={colors.muted}>{tc(it.meta)}</Text> : null}
              {it.body ? <Text color={colors.textSoft}>{tc(it.body)}</Text> : null}
              {id === 'img' ? <Button title={t('record.openPacs')} kind="secondary" small onPress={() => router.push({ pathname: '/patient/pacs', params: { entry: it.id ?? '' } })} /> : null}
              {it.action === 'Renew' ? <Button title={tc('Renew')} kind="secondary" small onPress={() => router.navigate('/patient/prescriptions')} /> : null}
            </Card>
          </FadeUp>
        ),
      )}
    </Screen>
  );
}

function AccessLog() {
  const t = useT();
  const { tc, dateTime } = useLang();
  const q = useQuery({ queryKey: ['access-log'], queryFn: () => api<{ when: string; who: string; action: string; what: string; reason: string | null }[]>('/record/access-log') });
  return (
    <Screen back title={t('record.accessLog')} subtitle={t('record.accessLogNote')}>
      {q.isLoading ? <Loading /> : null}
      {q.data?.length === 0 ? <Text color={colors.muted}>{t('record.empty')}</Text> : null}
      {q.data?.map((e, i) => (
        <Card key={i} style={{ gap: 4 }}>
          <Text variant="bodyStrong">{tc(e.who)}</Text>
          <Text variant="small" color={colors.muted}>{dateTime(e.when)}</Text>
          {e.reason ? <Chip label={`${t('record.breakGlass')}: ${e.reason}`} tone="WARN" /> : null}
        </Card>
      ))}
    </Screen>
  );
}
