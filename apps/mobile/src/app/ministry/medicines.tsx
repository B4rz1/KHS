import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { Button, Card, Choice, colors, ErrorView, Field, Icon, Loading, Notice, Screen, StatusTabs, Tag, Text, useLayout } from '@/ui';

interface Batch { id: string; batchNo: string; expiresOn: string; qcPassed: boolean; status: string; note: string | null }
interface Med { id: string; registrationNo: string; genericName: string; brandName: string; form: string; strength: string; manufacturer: string; country: string; officialPriceIQD: number | null; controlled: boolean; essential: boolean; status: string; statusNote: string | null; pharmaciesStocking: number; batches: Batch[] }
type Filter = 'ALL' | 'REGISTERED' | 'SUSPENDED' | 'RECALLED';

/** National medicine register: registration, released batches, official prices, recalls and suspensions. */
export default function Medicines() {
  const t = useT();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('ALL');
  const [adding, setAdding] = useState(false);
  const list = useQuery({ queryKey: ['ministry', 'medicines', q, filter], queryFn: () => api<Med[]>(`/ministry/medicines?q=${encodeURIComponent(q.trim())}${filter !== 'ALL' ? `&status=${filter}` : ''}`) });
  return (
    <Screen back title={t('ministry.medicines')} maxWidth={1000} refreshing={list.isRefetching} onRefresh={() => void list.refetch()}>
      <Text color={colors.textSoft}>{t('ministry.medicinesIntro')}</Text>
      {adding ? <MedicineForm onDone={() => setAdding(false)} /> : <Button title={t('ministry.registerMedicine')} icon={<Icon name="plus" color={colors.white} size={18} />} onPress={() => setAdding(true)} />}
      <Field label={t('ministry.searchMedicine')} value={q} onChangeText={setQ} />
      <StatusTabs<Filter> value={filter} onChange={setFilter} options={[{ key: 'ALL', label: t('ministry.all') }, { key: 'REGISTERED', label: t('ministry.statusREGISTERED') }, { key: 'SUSPENDED', label: t('ministry.statusSUSPENDED') }, { key: 'RECALLED', label: t('ministry.statusRECALLED') }]} />
      {list.isLoading ? <Loading /> : list.isError ? <ErrorView onRetry={() => void list.refetch()} /> : null}
      {list.data?.map((m) => <MedRow key={m.id} m={m} />)}
    </Screen>
  );
}

function MedRow({ m }: { m: Med }) {
  const t = useT();
  const { tc, d, date } = useLang();
  const qc = useQueryClient();
  const [mode, setMode] = useState<'none' | 'status' | 'batch'>('none');
  const [status, setStatus] = useState<string | null>(null);
  const [batchNo, setBatchNo] = useState<string | null>('ALL');
  const [note, setNote] = useState('');
  const [nb, setNb] = useState({ batchNo: '', expiresOn: '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = async (fn: () => Promise<string | null>) => {
    setBusy(true);
    setError(null);
    try {
      setMsg(await fn());
      await qc.invalidateQueries({ queryKey: ['ministry'] });
      setMode('none');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };
  const bad = m.status !== 'REGISTERED';
  return (
    <Card accent={bad ? colors.emergency : m.batches.some((b) => b.status === 'RECALLED') ? '#ED8B00' : colors.primary} style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <Text variant="h3" style={{ flexShrink: 1 }}>{tc(m.genericName)} {m.strength}</Text>
        <Text color={colors.muted}>{m.brandName} · {tc(m.form)}</Text>
        <Tag label={t(`ministry.status${m.status}`)} tone={bad ? 'BAD' : 'OK'} />
        {m.essential ? <Tag label={t('medcheck.essential')} tone="INFO" /> : null}
        {m.controlled ? <Tag label={t('medcheck.controlled')} tone="WARN" /> : null}
      </View>
      <Text variant="small" color={colors.muted}>{m.registrationNo} · {m.manufacturer}, {tc(m.country)}{m.officialPriceIQD ? ` · ${d(m.officialPriceIQD.toLocaleString('en'))} ${t('medcheck.iqd')}` : ''} · {t('ministry.stockedBy', { n: d(String(m.pharmaciesStocking)) })}</Text>
      {m.statusNote ? <Text variant="small" color={colors.emergency}>{tc(m.statusNote)}</Text> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {m.batches.map((b) => (
          <View key={b.id} style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, borderWidth: 1, borderColor: b.status === 'RECALLED' ? colors.emergency : colors.border, backgroundColor: b.status === 'RECALLED' ? '#FBE9E7' : colors.white }}>
            <Text variant="caption" weight={600} color={b.status === 'RECALLED' ? colors.emergency : colors.text}>{b.batchNo} · {date(`${b.expiresOn}T00:00:00.000Z`)}{b.status === 'RECALLED' ? ` · ${t('ministry.statusRECALLED')}` : ''}</Text>
          </View>
        ))}
      </View>
      {msg ? <Notice tone="ok">{msg}</Notice> : null}
      {error ? <Text color={colors.emergency}>{error}</Text> : null}
      {mode === 'none' ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Button title={t('ministry.recallOrSuspend')} kind="secondary" small onPress={() => { setMsg(null); setMode('status'); }} />
          <Button title={t('ministry.addBatch')} kind="ghost" small onPress={() => { setMsg(null); setMode('batch'); }} />
        </View>
      ) : null}
      {mode === 'status' ? (
        <View style={{ gap: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
          <Choice label={t('ministry.action')} value={status} onChange={setStatus} options={[{ key: 'RECALLED', label: t('ministry.doRecall') }, { key: 'SUSPENDED', label: t('ministry.doSuspend') }, { key: 'REGISTERED', label: t('ministry.doRestore') }]} />
          <Choice label={t('ministry.applyTo')} value={batchNo} onChange={setBatchNo} options={[{ key: 'ALL', label: t('ministry.wholeProduct') }, ...m.batches.map((b) => ({ key: b.batchNo, label: `${t('medcheck.batch')} ${b.batchNo}` }))]} />
          <Field label={t('ministry.reasonPublic')} hint={t('ministry.reasonPublicHint')} value={note} onChangeText={setNote} multiline />
          {status === 'RECALLED' ? <Notice tone="danger">{t('ministry.recallWarning')}</Notice> : null}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title={t('ministry.confirm')} kind={status === 'RECALLED' ? 'danger' : 'primary'} loading={busy} disabled={!status || note.trim().length < 5} onPress={() => void run(async () => {
              const r = await api<{ pharmaciesAffected: number }>(`/ministry/medicines/${m.id}/status`, { method: 'POST', body: { status, note: note.trim(), batchNo: batchNo === 'ALL' ? undefined : batchNo } });
              return t('ministry.statusSaved', { n: d(String(r.pharmaciesAffected)) });
            })} />
            <Button title={t('common.cancel')} kind="secondary" onPress={() => setMode('none')} />
          </View>
        </View>
      ) : null}
      {mode === 'batch' ? (
        <View style={{ gap: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
          <Field label={t('medcheck.batch')} value={nb.batchNo} onChangeText={(v) => setNb({ ...nb, batchNo: v })} autoCapitalize="characters" />
          <Field label={t('ministry.expiryDate')} hint="YYYY-MM-DD" value={nb.expiresOn} onChangeText={(v) => setNb({ ...nb, expiresOn: v })} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title={t('ministry.releaseBatch')} loading={busy} disabled={nb.batchNo.trim().length < 2 || !/^\d{4}-\d{2}-\d{2}$/.test(nb.expiresOn.trim())} onPress={() => void run(async () => {
              await api(`/ministry/medicines/${m.id}/batches`, { method: 'POST', body: { batchNo: nb.batchNo.trim(), expiresOn: nb.expiresOn.trim() } });
              return t('ministry.batchReleased');
            })} />
            <Button title={t('common.cancel')} kind="secondary" onPress={() => setMode('none')} />
          </View>
        </View>
      ) : null}
    </Card>
  );
}

function MedicineForm({ onDone }: { onDone: () => void }) {
  const t = useT();
  const { wide } = useLayout();
  const qc = useQueryClient();
  const [f, setF] = useState({ registrationNo: '', genericName: '', brandName: '', form: '', strength: '', manufacturer: '', country: '', atcCode: '', price: '' });
  const [flags, setFlags] = useState<{ essential: string; controlled: string }>({ essential: 'no', controlled: 'no' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const row = { flexDirection: wide ? ('row' as const) : ('column' as const), gap: 10 };
  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await api('/ministry/medicines', { method: 'POST', body: { registrationNo: f.registrationNo, genericName: f.genericName, brandName: f.brandName, form: f.form, strength: f.strength, manufacturer: f.manufacturer, country: f.country, atcCode: f.atcCode || undefined, officialPriceIQD: f.price ? Number(f.price) : undefined, essential: flags.essential === 'yes', controlled: flags.controlled === 'yes' } });
      await qc.invalidateQueries({ queryKey: ['ministry', 'medicines'] });
      onDone();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };
  const ok = f.registrationNo.trim().length >= 4 && f.genericName.trim().length >= 2 && f.brandName.trim() && f.form.trim().length >= 2 && f.strength.trim() && f.manufacturer.trim().length >= 2 && f.country.trim().length >= 2;
  return (
    <Card accent={colors.primary} style={{ gap: 14 }}>
      <Text variant="h3">{t('ministry.registerMedicine')}</Text>
      <View style={row}>
        <View style={{ flex: 1 }}><Field label={t('medcheck.registration')} value={f.registrationNo} onChangeText={set('registrationNo')} autoCapitalize="characters" /></View>
        <View style={{ flex: 1 }}><Field label={t('ministry.atc')} value={f.atcCode} onChangeText={set('atcCode')} autoCapitalize="characters" /></View>
      </View>
      <View style={row}>
        <View style={{ flex: 1 }}><Field label={t('ministry.generic')} value={f.genericName} onChangeText={set('genericName')} /></View>
        <View style={{ flex: 1 }}><Field label={t('ministry.brand')} value={f.brandName} onChangeText={set('brandName')} /></View>
      </View>
      <View style={row}>
        <View style={{ flex: 1 }}><Field label={t('medcheck.form')} value={f.form} onChangeText={set('form')} placeholder="Tablet" /></View>
        <View style={{ flex: 1 }}><Field label={t('ministry.strength')} value={f.strength} onChangeText={set('strength')} placeholder="500mg" /></View>
        <View style={{ flex: 1 }}><Field label={t('medcheck.price')} value={f.price} onChangeText={(v) => set('price')(v.replace(/\D/g, ''))} keyboardType="numeric" /></View>
      </View>
      <View style={row}>
        <View style={{ flex: 1 }}><Field label={t('ministry.manufacturer')} value={f.manufacturer} onChangeText={set('manufacturer')} /></View>
        <View style={{ flex: 1 }}><Field label={t('ministry.country')} value={f.country} onChangeText={set('country')} /></View>
      </View>
      <Choice label={t('medcheck.essential')} value={flags.essential} onChange={(v) => setFlags({ ...flags, essential: v })} options={[{ key: 'no', label: t('common.no') }, { key: 'yes', label: t('common.yes') }]} />
      <Choice label={t('medcheck.controlled')} value={flags.controlled} onChange={(v) => setFlags({ ...flags, controlled: v })} options={[{ key: 'no', label: t('common.no') }, { key: 'yes', label: t('common.yes') }]} />
      {error ? <Text color={colors.emergency}>{error}</Text> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button title={t('ministry.register')} loading={busy} disabled={!ok} onPress={() => void save()} />
        <Button title={t('common.cancel')} kind="secondary" onPress={onDone} />
      </View>
    </Card>
  );
}
