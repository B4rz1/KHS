import { View } from 'react-native';
import { useLang, useT } from '@/lib/i18n';
import { Card, colors, ErrorView, Loading, Notice, Screen, SectionTitle, Text, useLayout } from '@/ui';
import { useMyHealth } from '@/features/health';
import { VaccinationProgress, VaccinationSchedule } from '@/features/HealthViews';

/** Childhood vaccinations against the national schedule, and any other vaccines recorded. */
export default function Vaccinations() {
  const t = useT();
  const { tc, d, date } = useLang();
  const { desktop } = useLayout();
  const q = useMyHealth();
  const v = q.data?.vaccinations;
  return (
    <Screen back title={t('vax.title')} maxWidth={1000} refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
      {v ? (
        v.applies ? (
          <>
            <Text color={colors.textSoft}>{t('vax.intro')}</Text>
            {v.counts.overdue ? <Notice tone="danger" title={t('vax.overdueTitle')}>{t('vax.overdueText')}</Notice> : null}
            <View style={{ flexDirection: desktop ? 'row' : 'column', gap: 16, alignItems: 'flex-start' }}>
              <View style={{ flex: desktop ? 2 : undefined, gap: 12, width: '100%' }}>
                <VaccinationSchedule doses={v.doses} />
              </View>
              <View style={{ flex: desktop ? 1 : undefined, gap: 12, width: '100%' }}>
                <VaccinationProgress counts={v.counts} />
                {v.next ? (
                  <Card accent={v.next.status === 'OVERDUE' ? colors.emergency : colors.primary} style={{ gap: 4 }}>
                    <Text variant="smallStrong" color={colors.muted}>{t('vax.next')}</Text>
                    <Text variant="h3">{tc(v.next.name)}</Text>
                    <Text color={colors.textSoft}>{t('vax.doseN', { n: d(String(v.next.dose)) })} · {date(`${v.next.dueDate}T00:00:00.000Z`)}</Text>
                    <Text variant="small" color={colors.muted}>{t('vax.where')}</Text>
                  </Card>
                ) : null}
                <Notice tone="info">{t('vax.scheduleNote')}</Notice>
              </View>
            </View>
          </>
        ) : (
          <>
            <Text color={colors.textSoft}>{t('vax.adultIntro')}</Text>
            <SectionTitle>{t('vax.childhood')}</SectionTitle>
            {v.counts.given ? <VaccinationSchedule doses={v.doses.filter((x) => x.status === 'GIVEN')} /> : <Notice tone="info">{t('vax.adultNoRecords')}</Notice>}
          </>
        )
      ) : null}
      {v?.other.length ? (
        <>
          <SectionTitle>{t('vax.other')}</SectionTitle>
          {v.other.map((o) => <Card key={`${o.vaccine}${o.dose}`}><Text variant="bodyStrong">{tc(o.name)}</Text><Text variant="small" color={colors.muted}>{date(o.givenAt)}{o.facility ? ` · ${tc(o.facility)}` : ''}</Text></Card>)}
        </>
      ) : null}
    </Screen>
  );
}
