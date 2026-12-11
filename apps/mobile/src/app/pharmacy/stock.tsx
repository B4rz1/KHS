import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { Button, Card, Choice, colors, ErrorView, Field, Icon, Loading, Notice, Screen, StatusTabs, Tag, Text } from '@/ui';

type Filter = 'all' | 'low' | 'expiring' | 'recalled';
interface Item {
  id: string; batchNo: string; expiresOn: string; quantity: number; reorderLevel: number; low: boolean; expired: boolean; expiring: boolean; recalled: boolean;
  medicine: { id: string; genericName: string; brandName: string; strength: string; form: string; registrationNo: string; controlled: boolean; officialPriceIQD: number | null };
}

/** Pharmacy stock: what is on the shelf, what is running low, expiring or recalled. Only registered, released batches can be received. */
export default function Stock() {
  const t = useT();
  const { d } = useLang();
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const [receiving, setReceiving] = useState(false);
  const stock = useQuery({ queryKey: ['pharmacy', 'stock', filter, q], queryFn: () => api<{ items: Item[]; counts: Record<Filter, number> }>(`/pharmacy/stock?filter=${filter}&q=${encodeURIComponent(q.trim())}`) });
  const c = stock.data?.counts;
  return (
    <Screen back title={t('stock.title')} maxWidth={1000} refreshing={stock.isRefetching} onRefresh={() => void stock.refetch()}>
      {c?.recalled ? <Notice tone="danger" title={t('stock.recallTitle', { n: d(String(c.recalled)) })}>{t('stock.recallText')}</Notice> : null}
      {receiving ? <ReceiveForm onDone={() => setReceiving(false)} /> : <Button title={t('stock.receive')} icon={<Icon name="plus" color={colors.white} size={18} />} onPress={() => setReceiving(true)} />}
      <Field label={t('stock.search')} value={q} onChangeText={setQ} />
      <StatusTabs<Filter> value={filter} onChange={setFilter} options={[
        { key: 'all', label: t('stock.all'), count: c?.all },
        { key: 'low', label: t('stock.low'), count: c?.low, alert: !!c?.low },
        { key: 'expiring', label: t('stock.expiring'), count: c?.expiring },
        { key: 'recalled', label: t('stock.recalled'), count: c?.recalled, alert: !!c?.recalled },
      ]} />
      {stock.isLoading ? <Loading /> : stock.isError ? <ErrorView onRetry={() => void stock.refetch()} /> : null}
      {stock.data?.items.length === 0 ? <Text color={colors.muted}>{t('stock.empty')}</Text> : null}
      {stock.data?.items.map((i) => <StockRow key={i.id} i={i} />)}
    </Screen>
  );
}

function StockRow({ i }: { i: Item }) {
  const t = useT();
  const { tc, d, date } = useLang();
  const qc = useQueryClient();
  const [adjusting, setAdjusting] = useState(false);
  const [change, setChange] = useState('');
  const [reason, setReason] = useState<string>('DISPENSED');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const n = Math.abs(parseInt(change, 10)) * (reason === 'RETURNED' ? 1 : reason === 'COUNT_CORRECTION' && change.trim().startsWith('+') ? 1 : -1);
      await api(`/pharmacy/stock/${i.id}/adjust`, { method: 'POST', body: { change: n, reason } });
      await qc.invalidateQueries({ queryKey: ['pharmacy', 'stock'] });
      setAdjusting(false);
      setChange('');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card accent={i.recalled || i.expired ? colors.emergency : i.low ? '#ED8B00' : colors.border} style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <Text variant="h3" style={{ flexShrink: 1 }}>{tc(i.medicine.genericName)} {i.medicine.strength}</Text>
        <Text color={colors.muted}>{i.medicine.brandName} · {tc(i.medicine.form)}</Text>
        {i.recalled ? <Tag label={t('stock.recalledTag')} tone="BAD" /> : null}
        {i.expired ? <Tag label={t('stock.expiredTag')} tone="BAD" /> : i.expiring ? <Tag label={t('stock.expiringTag')} tone="WARN" /> : null}
        {i.low ? <Tag label={i.quantity === 0 ? t('stock.outTag') : t('stock.lowTag')} tone="WARN" /> : null}
        {i.medicine.controlled ? <Tag label={t('medcheck.controlled')} tone="INFO" /> : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18 }}>
        <Text><Text variant="bodyStrong">{d(String(i.quantity))}</Text> {t('stock.packs')}</Text>
        <Text color={colors.muted}>{t('medcheck.batch')} {i.batchNo}</Text>
        <Text color={i.expiring ? colors.emergency : colors.muted}>{t('medcheck.expires')} {date(`${i.expiresOn}T00:00:00.000Z`)}</Text>
        <Text color={colors.muted}>{i.medicine.registrationNo}</Text>
      </View>
      {i.recalled ? <Text color={colors.emergency}>{t('stock.recalledAction')}</Text> : null}
      {error ? <Text color={colors.emergency}>{error}</Text> : null}
      {adjusting ? (
        <View style={{ gap: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
          <Choice label={t('stock.reason')} value={reason} onChange={setReason} options={['DISPENSED', 'DAMAGED', 'EXPIRED', 'RETURNED', 'COUNT_CORRECTION'].map((k) => ({ key: k, label: t(`stock.r${k}`) }))} />
          <Field label={t('stock.packsChange')} hint={t('stock.packsChangeHint')} value={change} onChangeText={(x) => setChange(x.replace(/[^0-9+]/g, ''))} keyboardType="numeric" />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title={t('common.save')} loading={busy} disabled={!parseInt(change, 10)} onPress={() => void save()} />
            <Button title={t('common.cancel')} kind="secondary" onPress={() => setAdjusting(false)} />
          </View>
        </View>
      ) : <Button title={t('stock.adjust')} kind="ghost" small onPress={() => setAdjusting(true)} />}
    </Card>
  );
}

function ReceiveForm({ onDone }: { onDone: () => void }) {
  const t = useT();
  const { tc } = useLang();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [medicineId, setMedicineId] = useState<string | null>(null);
  const [batch, setBatch] = useState('');
  const [qty, setQty] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const meds = useQuery({ queryKey: ['medicines', q], enabled: q.trim().length >= 2, queryFn: () => api<{ id: string; genericName: string; brandName: string; strength: string; form: string; status: string }[]>(`/medicines?q=${encodeURIComponent(q.trim())}`) });
  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await api('/pharmacy/stock', { method: 'POST', body: { medicineId, batchNo: batch.trim(), quantity: parseInt(qty, 10) } });
      await qc.invalidateQueries({ queryKey: ['pharmacy', 'stock'] });
      onDone();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card accent={colors.primary} style={{ gap: 14 }}>
      <Text variant="h3">{t('stock.receive')}</Text>
      <Notice tone="info">{t('stock.receiveIntro')}</Notice>
      <Field label={t('stock.findMedicine')} value={q} onChangeText={setQ} placeholder="Amoxicillin" />
      {meds.data?.length ? <Choice label={t('medcheck.medicine')} value={medicineId} onChange={setMedicineId} options={meds.data.map((m) => ({ key: m.id, label: `${tc(m.genericName)} ${m.strength}`, hint: `${m.brandName} · ${tc(m.form)}${m.status !== 'REGISTERED' ? ` · ${m.status}` : ''}` }))} /> : null}
      <Field label={t('medcheck.batch')} value={batch} onChangeText={setBatch} autoCapitalize="characters" />
      <Field label={t('stock.packs')} value={qty} onChangeText={(x) => setQty(x.replace(/[^0-9]/g, ''))} keyboardType="numeric" />
      {error ? <Notice tone="danger">{error}</Notice> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button title={t('stock.receiveCta')} loading={busy} disabled={!medicineId || batch.trim().length < 2 || !parseInt(qty, 10)} onPress={() => void save()} />
        <Button title={t('common.cancel')} kind="secondary" onPress={onDone} />
      </View>
    </Card>
  );
}
