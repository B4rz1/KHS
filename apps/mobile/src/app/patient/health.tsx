import { useT } from '@/lib/i18n';
import { colors, ErrorView, Loading, Notice, Screen, Text } from '@/ui';
import { useMyHealth } from '@/features/health';
import { MeasurementCharts } from '@/features/HealthViews';

/** Health measurements over time: blood pressure, sugar, weight, cholesterol. */
export default function MyHealth() {
  const t = useT();
  const q = useMyHealth();
  return (
    <Screen back title={t('health.title')} maxWidth={1120} refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      <Text color={colors.textSoft}>{t('health.intro')}</Text>
      {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
      {q.data ? <MeasurementCharts h={q.data} /> : null}
      <Notice tone="info">{t('health.disclaimer')}</Notice>
    </Screen>
  );
}
