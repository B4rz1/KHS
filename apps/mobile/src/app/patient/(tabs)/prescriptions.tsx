import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { useInvalidate, usePrescriptions, type Facility } from '@/lib/queries';
import { Button, Card, Chip, colors, ErrorView, FadeUp, Icon, Loading, Screen, SectionTitle, Text } from '@/ui';
import { Choice, Tick } from '@/features/controls';

const STATUS_TONE: Record<string, string> = { WAITING: 'WARN', APPROVED: 'OK', READY: 'OK', COLLECTED: 'NEUTRAL', DECLINED: 'BAD' };
const STATUS_KEY: Record<string, string> = { WAITING: 'prescriptions.waiting', APPROVED: 'prescriptions.approved', READY: 'prescriptions.ready', COLLECTED: 'prescriptions.collected', DECLINED: 'prescriptions.declined' };

/** Ask your doctor to renew repeat medicines, collected from a pharmacy you choose. */
export default function Prescriptions() {
  const t = useT();
  const { tc, date } = useLang();
  const q = usePrescriptions();
  const invalidate = useInvalidate();
  const pharmacies = useQuery({ queryKey: ['pharmacies'], queryFn: () => api<Facility[]>('/facilities/pharmacies') });
  const [picked, setPicked] = useState<string[]>([]);
  const [pharmacyId, setPharmacyId] = useState<string | null>(null);
  const [choosingPharmacy, setChoosingPharmacy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const pharmacy = pharmacies.data?.find((p) => p.id === pharmacyId) ?? q.data?.pharmacy ?? null;
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      await api('/prescriptions/requests', { method: 'POST', body: { prescriptionIds: picked, pharmacyId: pharmacy?.id } });
      await invalidate('prescriptions');
      setPicked([]);
      setSent(true);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <Screen>
        <FadeUp style={{ alignItems: 'center', gap: 14, marginTop: 40 }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" color={colors.primary} size={38} strokeWidth={3} />
          </View>
          <Text variant="h1" align="center">{t('prescriptions.sent')}</Text>
          <Text color={colors.muted} align="center">{t('prescriptions.sentNote')}</Text>
        </FadeUp>
        <Button title={t('prescriptions.backTo')} full onPress={() => setSent(false)} />
      </Screen>
    );
  }

  return (
    <Screen title={t('prescriptions.title')} subtitle={t('prescriptions.choose')} refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
      {q.data?.medicines.map((m, i) => (
        <FadeUp key={m.id} index={i}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Tick checked={picked.includes(m.id)} onChange={() => toggle(m.id)} label={`${tc(m.name)} ${m.dose}`} />
              <Text variant="small" color={colors.muted} style={{ paddingStart: 36 }}>{tc(m.quantity)}{m.lastIssuedAt ? ` · ${date(m.lastIssuedAt)}` : ''}</Text>
            </View>
          </Card>
        </FadeUp>
      ))}
      {q.data && q.data.medicines.length === 0 ? <Text color={colors.muted}>{t('prescriptions.none')}</Text> : null}

      <SectionTitle>{t('prescriptions.collectFrom')}</SectionTitle>
      {pharmacy && !choosingPharmacy ? (
        <Choice selected onPress={() => setChoosingPharmacy(true)} title={tc(pharmacy.name)} subtitle={tc(`${pharmacy.address ?? ''}${pharmacy.address ? ', ' : ''}${pharmacy.city}`)} icon="pill" right={<Text variant="smallStrong" color={colors.primary}>{t('common.change')}</Text>} />
      ) : (
        pharmacies.data?.map((p) => (
          <Choice key={p.id} selected={pharmacy?.id === p.id} onPress={() => { setPharmacyId(p.id); setChoosingPharmacy(false); }} title={tc(p.name)} subtitle={tc(p.city)} icon="pill" />
        ))
      )}
      {error ? <Text color={colors.emergency}>{error}</Text> : null}
      <Button title={picked.length ? t('prescriptions.request', { count: picked.length }) : t('prescriptions.chooseOne')} disabled={!picked.length} loading={busy} onPress={() => void send()} full />

      <SectionTitle>{t('prescriptions.recent')}</SectionTitle>
      {q.data?.requests.map((r) => (
        <Card key={r.id} style={{ gap: 6 }}>
          <Chip label={t(STATUS_KEY[r.status] ?? 'prescriptions.waiting')} tone={STATUS_TONE[r.status] ?? 'NEUTRAL'} />
          <Text variant="bodyStrong">{r.medicines.map((m) => tc(m)).join(' · ')}</Text>
          <Text variant="small" color={colors.muted}>{date(r.createdAt)}{r.pharmacy ? ` · ${tc(r.pharmacy)}` : ''}</Text>
        </Card>
      ))}
    </Screen>
  );
}
