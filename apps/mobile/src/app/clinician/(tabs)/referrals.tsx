import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { Button, Card, colors, ErrorView, Field, Loading, Screen, StatusTabs, Tag, Text } from '@/ui';
import { dobIso } from '@/features/clinician';

type Tab = 'open' | 'done';
interface Referral {
  id: string; reference: string; specialty: string; reason: string; urgency: 'ROUTINE' | 'URGENT'; status: 'SENT' | 'ACCEPTED' | 'DECLINED';
  response: string | null; createdAt: string; decidedAt: string | null; from: { clinician: string; facility: string | null }; to: string; decidedBy: string | null;
  patient: { id: string; fullName: string; khsId: string; dateOfBirth: string };
}

/** Referrals sent to this hospital or clinic: accept or decline, with a reply. */
export default function Referrals() {
  const t = useT();
  const [tab, setTab] = useState<Tab>('open');
  const q = useQuery({ queryKey: ['clinician', 'referrals', tab], queryFn: () => api<Referral[]>(`/clinician/referrals?status=${tab}`) });
  return (
    <Screen title={t('referrals.title')} maxWidth={960} refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      <Text color={colors.muted}>{t('referrals.intro')}</Text>
      <StatusTabs<Tab> value={tab} onChange={setTab} options={[{ key: 'open', label: t('referrals.open') }, { key: 'done', label: t('referrals.done') }]} />
      {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
      {q.data?.length === 0 ? <Text color={colors.muted}>{t('referrals.empty')}</Text> : null}
      {q.data?.map((r) => <ReferralCard key={r.id} r={r} />)}
    </Screen>
  );
}

function ReferralCard({ r }: { r: Referral }) {
  const t = useT();
  const { tc, date, dateTime, d } = useLang();
  const qc = useQueryClient();
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const decide = async (decision: 'ACCEPT' | 'DECLINE') => {
    setBusy(decision);
    setError(null);
    try {
      await api(`/clinician/referrals/${r.id}/decide`, { method: 'POST', body: { decision, response: reply.trim() || undefined } });
      await qc.invalidateQueries({ queryKey: ['clinician', 'referrals'] });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(null);
    }
  };
  const urgent = r.urgency === 'URGENT';
  return (
    <Card accent={urgent && r.status === 'SENT' ? colors.emergency : colors.link} style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        {urgent ? <Tag label={t('orders.urgent')} tone="BAD" /> : <Tag label={t('orders.routine')} />}
        <Text variant="small" color={colors.muted}>{d(r.reference)} · {date(r.createdAt)}</Text>
        {r.status !== 'SENT' ? <Tag label={r.status === 'ACCEPTED' ? t('referrals.accepted') : t('referrals.declined')} tone={r.status === 'ACCEPTED' ? 'OK' : 'WARN'} /> : null}
      </View>
      <Text variant="h3">{tc(r.specialty)}</Text>
      <Text variant="bodyStrong" color={colors.link} onPress={() => router.push(`/clinician/patient/${r.patient.id}`)} style={{ textDecorationLine: 'underline' }}>
        {tc(r.patient.fullName)}
      </Text>
      <Text variant="small" color={colors.muted}>{d(r.patient.khsId)} · {t('profile.dateOfBirth')} {date(dobIso(r.patient.dateOfBirth))}</Text>
      <View style={{ gap: 4, padding: 12, backgroundColor: colors.bgMid, borderRadius: 14 }}>
        <Text variant="smallStrong">{t('referrals.reason')}</Text>
        <Text>{tc(r.reason)}</Text>
      </View>
      <Text variant="small" color={colors.muted}>{t('referrals.from')} {tc(r.from.clinician)}{r.from.facility ? `, ${tc(r.from.facility)}` : ''}</Text>
      {r.status === 'SENT' ? (
        <>
          <Field label={t('referrals.reply')} hint={t('referrals.replyHint')} value={reply} onChangeText={setReply} multiline />
          {error ? <Text color={colors.emergency}>{error}</Text> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <Button title={t('referrals.accept')} loading={busy === 'ACCEPT'} onPress={() => void decide('ACCEPT')} />
            <Button title={t('referrals.decline')} kind="secondary" loading={busy === 'DECLINE'} onPress={() => void decide('DECLINE')} />
          </View>
        </>
      ) : (
        <Text variant="small" color={colors.muted}>
          {r.decidedBy ? `${tc(r.decidedBy)} · ` : ''}{r.decidedAt ? dateTime(r.decidedAt) : ''}{r.response ? `\n${tc(r.response)}` : ''}
        </Text>
      )}
    </Card>
  );
}
