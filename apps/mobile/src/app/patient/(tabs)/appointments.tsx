import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { api } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { useAppointments, useInvalidate, type Appointment } from '@/lib/queries';
import { Button, Card, colors, ErrorView, FadeUp, Icon, Loading, Screen, SectionTitle, Text } from '@/ui';
import { AppointmentWhen } from '@/features/appointment';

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
      <SectionTitle>{t('appointments.past')}</SectionTitle>
      {q.data?.past.slice(0, 5).map((a) => (
        <Card key={a.id} style={{ gap: 4, opacity: 0.85 }}>
          <AppointmentWhen a={a} />
          <Text variant="caption" color={a.status === 'CANCELLED' ? colors.emergency : colors.muted}>{a.status === 'CANCELLED' ? t('appointments.cancel') : ''}</Text>
        </Card>
      ))}
      <Button title={t('appointments.seeAll')} kind="ghost" onPress={() => router.navigate('/patient/record/visits')} />
    </Screen>
  );
}

function UpcomingCard({ a }: { a: Appointment }) {
  const t = useT();
  const { tc } = useLang();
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
    <Card style={{ gap: 10 }}>
      <AppointmentWhen a={a} />
      {a.reason ? <Text variant="small" color={colors.muted}>{tc(a.reason)}</Text> : null}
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
