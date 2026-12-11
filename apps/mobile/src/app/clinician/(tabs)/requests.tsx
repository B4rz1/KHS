import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { Button, Card, Chip, colors, ErrorView, Loading, Screen, Text } from '@/ui';
import { clinicianRx, type RxRequest } from '@/features/clinician';

const TONE: Record<string, string> = { WAITING: 'WARN', APPROVED: 'OK', READY: 'OK', DECLINED: 'BAD' };
const LABEL: Record<string, string> = { WAITING: 'prescriptions.waiting', APPROVED: 'prescriptions.approved', READY: 'prescriptions.ready', DECLINED: 'prescriptions.declined' };

/** Repeat prescription requests: approve, decline, or undo your own decision. */
export default function Requests() {
  const t = useT();
  const q = useQuery(clinicianRx);
  return (
    <Screen title={t('clinician.requests')} refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
      {q.data?.length === 0 ? <Text color={colors.muted}>{t('clinician.noRequests')}</Text> : null}
      {q.data?.map((r) => <RequestCard key={r.id} r={r} onChange={() => void q.refetch()} />)}
    </Screen>
  );
}

function RequestCard({ r, onChange }: { r: RxRequest; onChange: () => void }) {
  const t = useT();
  const { tc, date, d } = useLang();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const decide = async (decision: 'APPROVE' | 'DECLINE' | 'UNDO') => {
    setBusy(decision);
    setError(null);
    try {
      await api(`/clinician/rx-requests/${r.id}/decide`, { method: 'POST', body: { decision } });
      onChange();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(null);
    }
  };
  return (
    <Card style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <Text variant="bodyStrong" style={{ flex: 1 }} onPress={() => router.push(`/clinician/patient/${r.patient.id}`)}>{tc(r.patient.fullName)}</Text>
        <Chip label={t(LABEL[r.status] ?? 'prescriptions.waiting')} tone={TONE[r.status] ?? 'NEUTRAL'} />
      </View>
      <Text variant="small" color={colors.muted}>{d(r.patient.khsId)} · {date(r.createdAt)}</Text>
      {r.medicines.map((m) => <Text key={m}>• {tc(m)}</Text>)}
      {r.note ? <Text variant="small" color={colors.textSoft}>{tc(r.note)}</Text> : null}
      {error ? <Text variant="small" color={colors.emergency}>{error}</Text> : null}
      {r.status === 'WAITING' ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button title={t('clinician.approve')} small loading={busy === 'APPROVE'} onPress={() => void decide('APPROVE')} />
          <Button title={t('clinician.decline')} kind="secondary" small loading={busy === 'DECLINE'} onPress={() => void decide('DECLINE')} />
        </View>
      ) : r.status !== 'READY' ? (
        <Button title={t('clinician.undo')} kind="ghost" small loading={busy === 'UNDO'} onPress={() => void decide('UNDO')} />
      ) : null}
    </Card>
  );
}
