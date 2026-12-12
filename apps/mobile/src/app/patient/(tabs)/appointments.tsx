import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { api } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { useAppointments, useInvalidate, type Appointment } from '@/lib/queries';
import { Button, Card, colors, ErrorView, FadeUp, Icon, Loading, Screen, SectionTitle, surface, Text } from '@/ui';
import { AppointmentWhen } from '@/features/appointment';
import { DateLeaf, useCountdown } from '@/features/PatientDashboard';

export default function Appointments() {
  const t = useT();
  const q = useAppointments();
  return (
    <Screen title={t('appointments.title')} refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      <Button title={t('appointments.book')} onPress={() => router.push('/patient/book')} full icon={<Icon name="plus" color={colors.white} size={18} />} />
      <SectionTitle>{t('appointments.upcoming')}</SectionTitle>
      {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
      {q.data?.upcoming.length === 0 ? <Text color={colors.muted}>{t('appointments.nothing')}</Text> : null}
      {q.data?.upcoming.map((a, i) => (
        <FadeUp key={a.id} index={i}>
          <UpcomingCard a={a} />
        </FadeUp>
      ))}
      {q.data?.past.length ? <SectionTitle>{t('appointments.pastVisits')}</SectionTitle> : null}
      {q.data?.past.length ? (
        <View style={[surface(1), { paddingVertical: 4 }]}>
          {q.data.past.slice(0, 6).map((a, i) => <PastRow key={a.id} a={a} first={!i} />)}
        </View>
      ) : null}
      <Button title={t('appointments.seeAll')} kind="ghost" onPress={() => router.navigate('/patient/record/visits')} />
    </Screen>
  );
}

function UpcomingCard({ a }: { a: Appointment }) {
  const t = useT();
  const { tc } = useLang();
  const when = useCountdown()(a.start);
  const invalidate = useInvalidate();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const cancel = async () => {
    setBusy(true);
    try {
      await api(`/appointments/${a.id}/cancel`, { method: 'POST' });
      await invalidate('appointments');
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  };
  return (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
        <DateLeaf iso={a.start} />
        <View style={{ flex: 1, gap: 4 }}>
          {when ? <Text variant="caption" weight={700} color={colors.primary}>{when}</Text> : null}
          <AppointmentWhen a={a} />
          {a.reason ? <Text variant="small" color={colors.muted}>{tc(a.reason)}</Text> : null}
        </View>
      </View>
      {confirm ? (
        <View style={{ gap: 10, padding: 12, borderRadius: 14, backgroundColor: colors.badBg }}>
          <Text color={colors.badFg}>{t('appointments.confirmCancel')}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button title={t('appointments.yesCancel')} kind="danger" small loading={busy} onPress={() => void cancel()} />
            <Button title={t('appointments.keep')} kind="secondary" small onPress={() => setConfirm(false)} />
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button title={t('appointments.cancel')} kind="secondary" small onPress={() => setConfirm(true)} />
          <Button title={t('home.directions')} kind="secondary" small />
        </View>
      )}
    </Card>
  );
}

function PastRow({ a, first }: { a: Appointment; first: boolean }) {
  const t = useT();
  const { tc, dateTime } = useLang();
  const cancelled = a.status === 'CANCELLED';
  const who = a.clinician ? tc(a.clinician) : tc(a.service);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderTopWidth: first ? 0 : 1, borderColor: colors.border }}>
      <DateLeaf iso={a.start} size={48} tone="grey" />
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="smallStrong" numberOfLines={1}>{who}</Text>
        <Text variant="caption" color={colors.muted} numberOfLines={1}>{dateTime(a.start)} · {tc(a.facility.name)}</Text>
      </View>
      <Text variant="caption" weight={700} color={cancelled ? colors.badFg : colors.okFg} style={{ paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: cancelled ? colors.badBg : colors.okBg, overflow: 'hidden' }}>
        {t(cancelled ? 'appointments.cancelled' : 'appointments.attended')}
      </Text>
    </View>
  );
}
