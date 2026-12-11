import { useQuery } from '@tanstack/react-query';
import { View } from 'react-native';
import { api } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { ErrorView, Loading, Notice, Screen } from '@/ui';
import { Timeline, type TimelineEvent } from '@/features/access';

/** My care across every department and facility, in one place. */
export default function PatientTimeline() {
  const t = useT();
  const { actingFor } = useSession();
  const q = useQuery({ queryKey: ['timeline', actingFor ?? 'self'], queryFn: () => api<TimelineEvent[]>('/record/timeline') });
  return (
    <Screen back title={t('timeline.title')} subtitle={t('timeline.subtitle')} maxWidth={900} refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
      {q.data ? (
        <View style={{ gap: 16 }}>
          <Timeline events={q.data} />
          <Notice tone="info">{t('timeline.note')}</Notice>
        </View>
      ) : null}
    </Screen>
  );
}
