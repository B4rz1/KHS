import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { useInvalidate, usePrescriptions, type Facility } from '@/lib/queries';
import { Button, Chip, colors, ErrorView, FadeUp, Icon, IconTile, Loading, Screen, SectionTitle, surface, Text, transition, type IconName } from '@/ui';
import { Choice } from '@/features/controls';

const STATUS_TONE: Record<string, string> = { WAITING: 'WARN', APPROVED: 'OK', READY: 'OK', COLLECTED: 'NEUTRAL', DECLINED: 'BAD' };
const STATUS_ICON: Record<string, IconName> = { WAITING: 'clock', APPROVED: 'check', READY: 'pill', COLLECTED: 'check', DECLINED: 'alert' };
const STATUS_KEY: Record<string, string> = { WAITING: 'prescriptions.waiting', APPROVED: 'prescriptions.approved', READY: 'prescriptions.ready', COLLECTED: 'prescriptions.collected', DECLINED: 'prescriptions.declined' };

/** Ask your doctor to renew repeat medicines, collected from a pharmacy you choose. */
export default function Prescriptions() {
  const t = useT();
  const { tc, date, d } = useLang();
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
      {q.data?.medicines.length ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text variant="overline" color={colors.muted}>{t('prescriptions.repeat')}</Text>
          {picked.length ? <Text variant="caption" weight={700} color={colors.primary}>{t('prescriptions.selected', { n: d(String(picked.length)) })}</Text> : null}
        </View>
      ) : null}
      {q.data?.medicines.map((m, i) => {
        const on = picked.includes(m.id);
        return (
          <FadeUp key={m.id} index={i}>
            <Pressable onPress={() => toggle(m.id)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${tc(m.name)}, ${tc(m.dose)}`}
              style={(st) => [surface(1), { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderWidth: on ? 2 : 1, borderColor: on ? colors.primary : (st as { hovered?: boolean }).hovered ? colors.borderStrong : 'rgba(15,23,42,0.06)', backgroundColor: on ? '#F4FBF7' : colors.white, margin: on ? 0 : 1 }, transition]}>
              <IconTile name="pill" size={46} soft />
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="bodyStrong" style={{ fontSize: 17 }}>{tc(m.name)}</Text>
                <Text color={colors.textSoft}>{tc(m.dose)}</Text>
                <Text variant="caption" color={colors.muted}>{tc(m.quantity)}{m.lastIssuedAt ? ` · ${t('prescriptions.lastIssued', { date: date(m.lastIssuedAt) })}` : ''}</Text>
              </View>
              <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: on ? colors.primary : colors.borderStrong, backgroundColor: on ? colors.primary : colors.white, alignItems: 'center', justifyContent: 'center' }}>
                {on ? <Icon name="check" color={colors.white} size={16} strokeWidth={3} /> : null}
              </View>
            </Pressable>
          </FadeUp>
        );
      })}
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
      {q.data?.requests.map((r) => {
        const tone = STATUS_TONE[r.status] ?? 'NEUTRAL';
        const fg = tone === 'OK' ? colors.okFg : tone === 'WARN' ? colors.warnFg : tone === 'BAD' ? colors.badFg : colors.neutralFg;
        const bg = tone === 'OK' ? colors.okBg : tone === 'WARN' ? colors.warnBg : tone === 'BAD' ? colors.badBg : colors.neutralBg;
        return (
          <View key={r.id} style={[surface(1), { flexDirection: 'row', gap: 14, padding: 16, alignItems: 'flex-start' }]}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={STATUS_ICON[r.status] ?? 'clock'} color={fg} size={18} strokeWidth={2.4} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text variant="bodyStrong">{r.medicines.map((m) => tc(m)).join(' · ')}</Text>
              <Text variant="small" color={colors.muted}>{date(r.createdAt)}{r.pharmacy ? ` · ${tc(r.pharmacy)}` : ''}</Text>
            </View>
            <Chip label={t(STATUS_KEY[r.status] ?? 'prescriptions.waiting')} tone={tone} />
          </View>
        );
      })}
    </Screen>
  );
}
