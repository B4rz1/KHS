import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { Button, Card, Choice, colors, ErrorView, Field, Icon, Loading, Notice, Screen, Stat, StatGrid, StatusTabs, Tag, Text, useLayout } from '@/ui';
import { ageOf, hospitalSummary, NOT_TRIAGED, TRIAGE, wardsQuery, type EdVisit } from '@/features/hospital';

type Scope = 'active' | 'done';

/** Emergency department board: arrivals, triage, waiting times against target, and outcome. */
export default function Emergency() {
  const t = useT();
  const { tc, d } = useLang();
  const [scope, setScope] = useState<Scope>('active');
  const [adding, setAdding] = useState(false);
  const summary = useQuery(hospitalSummary);
  const board = useQuery({ queryKey: ['hospital', 'ed', scope], queryFn: () => api<EdVisit[]>(`/hospital/ed?scope=${scope}`), refetchInterval: 30_000 });
  const s = summary.data;
  return (
    <Screen back maxWidth={1180} refreshing={board.isRefetching} onRefresh={() => { void board.refetch(); void summary.refetch(); }}>
      <View style={{ gap: 4 }}>
        <Text color={colors.muted}>{s ? tc(s.hospital.name) : ''}</Text>
        <Text variant="h1" accessibilityRole="header">{t('hospital.edTitle')}</Text>
      </View>
      {s ? (
        <StatGrid>
          <Stat label={t('hospital.waiting')} value={d(String(s.waiting))} hint={t('hospital.notTriagedN', { n: d(String(s.notTriaged)) })} tone={s.notTriaged ? 'warn' : 'default'} />
          <Stat label={t('hospital.overTarget')} value={d(String(s.overTarget))} hint={t('hospital.longestWait', { n: d(String(s.longestWait)) })} tone={s.overTarget ? 'bad' : 'good'} />
          <Stat label={t('hospital.inTreatment')} value={d(String(s.treating))} />
          <Stat label={t('hospital.freeBeds')} value={d(String(s.free))} hint={t('hospital.ofBeds', { n: d(String(s.beds)) })} tone={s.free < 3 ? 'bad' : 'good'} />
        </StatGrid>
      ) : null}
      {adding ? <ArrivalForm onDone={() => setAdding(false)} /> : <Button title={t('hospital.registerArrival')} icon={<Icon name="plus" color={colors.white} size={18} />} onPress={() => setAdding(true)} />}
      <StatusTabs<Scope> value={scope} onChange={setScope} options={[{ key: 'active', label: t('hospital.inDepartment'), count: s ? s.waiting + s.treating : undefined }, { key: 'done', label: t('hospital.recentlyLeft') }]} />
      {board.isLoading ? <Loading /> : board.isError ? <ErrorView onRetry={() => void board.refetch()} /> : null}
      {board.data?.length === 0 ? <Text color={colors.muted}>{t('hospital.edEmpty')}</Text> : null}
      {board.data?.map((v) => <EdCard key={v.id} v={v} />)}
    </Screen>
  );
}

function ArrivalForm({ onDone }: { onDone: () => void }) {
  const t = useT();
  const qc = useQueryClient();
  const [identifier, setIdentifier] = useState('');
  const [mode, setMode] = useState<'WALK_IN' | 'AMBULANCE'>('WALK_IN');
  const [complaint, setComplaint] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await api('/hospital/ed', { method: 'POST', body: { identifier, arrivalMode: mode, complaint } });
      await qc.invalidateQueries({ queryKey: ['hospital'] });
      onDone();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card accent={colors.primary} style={{ gap: 14 }}>
      <Text variant="h3">{t('hospital.registerArrival')}</Text>
      <Field label={t('hospital.identifier')} hint={t('hospital.identifierHint')} value={identifier} onChangeText={setIdentifier} autoCapitalize="characters" />
      <Choice label={t('hospital.arrivedBy')} value={mode} onChange={setMode} options={[{ key: 'WALK_IN', label: t('hospital.walkIn') }, { key: 'AMBULANCE', label: t('hospital.ambulance') }]} />
      <Field label={t('hospital.complaint')} value={complaint} onChangeText={setComplaint} placeholder={t('hospital.complaintPlaceholder')} />
      {error ? <Text color={colors.emergency}>{error}</Text> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Button title={t('hospital.addToBoard')} loading={busy} disabled={identifier.trim().length < 4 || complaint.trim().length < 3} onPress={() => void save()} />
        <Button title={t('common.cancel')} kind="secondary" onPress={onDone} />
      </View>
    </Card>
  );
}

function EdCard({ v }: { v: EdVisit }) {
  const t = useT();
  const { tc, d, time } = useLang();
  const { wide } = useLayout();
  const qc = useQueryClient();
  const [mode, setMode] = useState<'none' | 'triage' | 'discharge' | 'admit'>('none');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tri = v.triage ? TRIAGE[v.triage]! : null;
  const active = v.status === 'WAITING' || v.status === 'IN_TREATMENT';
  const act = async (path: string, body: object = {}) => {
    setBusy(true);
    setError(null);
    try {
      await api(`/hospital/ed/${v.id}/${path}`, { method: 'POST', body });
      await qc.invalidateQueries({ queryKey: ['hospital'] });
      setMode('none');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };
  const o = v.observations;
  const obs = o ? [o.pulse && `${t('hospital.pulse')} ${o.pulse}`, o.systolic && `${t('hospital.bp')} ${o.systolic}/${o.diastolic ?? '?'}`, o.temperature && `${o.temperature}°C`, o.spo2 && `SpO₂ ${o.spo2}%`, o.respRate && `${t('hospital.rr')} ${o.respRate}`, o.pain !== undefined && `${t('hospital.pain')} ${o.pain}/10`].filter(Boolean).join(' · ') : '';
  return (
    <View style={{ flexDirection: 'row', backgroundColor: colors.white, borderRadius: 18, borderWidth: 1, borderColor: v.overTarget ? colors.emergency : 'rgba(15,23,42,0.06)', boxShadow: '0 1px 2px rgba(15,23,42,.04), 0 4px 14px rgba(15,23,42,.06)', overflow: 'hidden' }}>
      <View style={{ width: wide ? 92 : 64, backgroundColor: tri?.bg ?? NOT_TRIAGED.bg, alignItems: 'center', justifyContent: 'center', padding: 6, gap: 2 }}>
        <Text variant="h2" color={tri?.fg ?? NOT_TRIAGED.fg} align="center">{tri ? d(String(v.triage)) : '?'}</Text>
        <Text variant="caption" weight={700} color={tri?.fg ?? NOT_TRIAGED.fg} align="center">{tri ? t(tri.key) : t('hospital.notTriaged')}</Text>
      </View>
      <View style={{ flex: 1, padding: 14, gap: 8 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <Text variant="h3" style={{ flexShrink: 1 }}>{tc(v.patient.fullName)}</Text>
          <Text color={colors.muted}>{d(String(ageOf(v.patient.dateOfBirth)))} · {t(v.patient.sex === 'Female' ? 'hospital.female' : 'hospital.male')} · {d(v.patient.khsId)}</Text>
          {v.arrivalMode === 'AMBULANCE' ? <Tag label={t('hospital.ambulance')} tone="INFO" /> : null}
          {v.status === 'IN_TREATMENT' ? <Tag label={t('hospital.beingSeen')} tone="OK" /> : null}
          {v.status === 'ADMITTED' ? <Tag label={t('hospital.admitted')} tone="INFO" /> : null}
          {v.status === 'DISCHARGED' ? <Tag label={t('hospital.dischargedHome')} /> : null}
        </View>
        <Text variant="bodyStrong">{tc(v.complaint)}</Text>
        {obs ? <Text variant="small" color={colors.textSoft}>{d(obs)}</Text> : null}
        <Text variant="small" color={v.overTarget ? colors.emergency : colors.muted} weight={v.overTarget ? 700 : 400}>
          {t('hospital.arrived')} {time(v.arrivedAt)} · {active ? t('hospital.waitedMin', { n: d(String(v.waitedMinutes)) }) : ''}{tri && active ? ` · ${t('hospital.target', { n: d(String(tri.target)) })}` : ''}{v.overTarget ? ` · ${t('hospital.overTargetShort')}` : ''}
        </Text>
        {v.seenBy ? <Text variant="small" color={colors.muted}>{t('hospital.seenBy')} {tc(v.seenBy)}</Text> : null}
        {v.admittedTo ? <Text variant="small" color={colors.muted}>{t('hospital.admittedTo')} {tc(v.admittedTo)}</Text> : null}
        {v.outcomeNote && !active ? <Text variant="small" color={colors.textSoft}>{tc(v.outcomeNote)}</Text> : null}
        {error ? <Text color={colors.emergency}>{error}</Text> : null}
        {active && mode === 'none' ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Button title={v.triage ? t('hospital.retriage') : t('hospital.triage')} small kind={v.triage ? 'secondary' : 'primary'} onPress={() => setMode('triage')} />
            {v.status === 'WAITING' ? <Button title={t('hospital.seeNow')} small kind="secondary" loading={busy} onPress={() => void act('seen')} /> : null}
            <Button title={t('hospital.openRecord')} small kind="secondary" onPress={() => router.push(`/clinician/patient/${v.patient.id}`)} />
            <Button title={t('hospital.admit')} small kind="secondary" onPress={() => setMode('admit')} />
            <Button title={t('hospital.discharge')} small kind="secondary" onPress={() => setMode('discharge')} />
          </View>
        ) : null}
        {mode === 'triage' ? <TriageForm v={v} busy={busy} onSave={(b) => void act('triage', b)} onCancel={() => setMode('none')} /> : null}
        {mode === 'discharge' ? <NoteForm label={t('hospital.dischargeNote')} hint={t('hospital.dischargeNoteHint')} min={5} cta={t('hospital.dischargeHome')} busy={busy} onSave={(note) => void act('discharge', { note })} onCancel={() => setMode('none')} /> : null}
        {mode === 'admit' ? <AdmitForm busy={busy} onSave={(b) => void act('admit', b)} onCancel={() => setMode('none')} /> : null}
      </View>
    </View>
  );
}

function TriageForm({ v, busy, onSave, onCancel }: { v: EdVisit; busy: boolean; onSave: (b: object) => void; onCancel: () => void }) {
  const t = useT();
  const o = v.observations ?? {};
  const [cat, setCat] = useState<string | null>(v.triage ? String(v.triage) : null);
  const [f, setF] = useState<Record<string, string>>({ pulse: o.pulse?.toString() ?? '', systolic: o.systolic?.toString() ?? '', diastolic: o.diastolic?.toString() ?? '', temperature: o.temperature?.toString() ?? '', spo2: o.spo2?.toString() ?? '', respRate: o.respRate?.toString() ?? '', pain: o.pain?.toString() ?? '' });
  const num = (k: string) => (f[k]?.trim() ? Number(f[k]) : undefined);
  const field = (k: string, label: string) => (
    <View style={{ flex: 1, minWidth: 110 }}><Field label={label} value={f[k]} onChangeText={(x) => setF({ ...f, [k]: x.replace(/[^0-9.]/g, '') })} keyboardType="numeric" /></View>
  );
  return (
    <View style={{ gap: 12, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
      <Choice label={t('hospital.triageCategory')} value={cat} onChange={setCat} options={[1, 2, 3, 4, 5].map((n) => ({ key: String(n), label: `${n} · ${t(TRIAGE[n]!.key)}`, hint: t('hospital.seeWithin', { n: String(TRIAGE[n]!.target) }) }))} />
      <Text variant="bodyStrong">{t('hospital.observations')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {field('pulse', t('hospital.pulse'))}{field('systolic', t('hospital.systolic'))}{field('diastolic', t('hospital.diastolic'))}{field('temperature', t('hospital.temperature'))}
        {field('spo2', 'SpO₂ %')}{field('respRate', t('hospital.rr'))}{field('pain', t('hospital.painScore'))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Button title={t('hospital.saveTriage')} loading={busy} disabled={!cat} onPress={() => onSave({ triage: Number(cat), observations: Object.fromEntries(Object.keys(f).map((k) => [k, num(k)]).filter(([, x]) => x !== undefined && !Number.isNaN(x))) })} />
        <Button title={t('common.cancel')} kind="secondary" onPress={onCancel} />
      </View>
    </View>
  );
}

export function NoteForm({ label, hint, min, cta, busy, onSave, onCancel }: { label: string; hint?: string; min: number; cta: string; busy: boolean; onSave: (s: string) => void; onCancel: () => void }) {
  const t = useT();
  const [note, setNote] = useState('');
  return (
    <View style={{ gap: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
      <Field label={label} hint={hint} value={note} onChangeText={setNote} multiline />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Button title={cta} loading={busy} disabled={note.trim().length < min} onPress={() => onSave(note.trim())} />
        <Button title={t('common.cancel')} kind="secondary" onPress={onCancel} />
      </View>
    </View>
  );
}

function AdmitForm({ busy, onSave, onCancel }: { busy: boolean; onSave: (b: object) => void; onCancel: () => void }) {
  const t = useT();
  const { tc, d } = useLang();
  const wards = useQuery(wardsQuery);
  const [wardId, setWardId] = useState<string | null>(null);
  const [bedId, setBedId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const ward = wards.data?.find((w) => w.id === wardId);
  const free = ward?.beds.filter((b) => !b.admission) ?? [];
  if (wards.isLoading) return <Loading />;
  return (
    <View style={{ gap: 12, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
      <Choice label={t('hospital.ward')} value={wardId} onChange={(w) => { setWardId(w); setBedId(null); }} options={(wards.data ?? []).map((w) => ({ key: w.id, label: tc(w.name), hint: t('hospital.freeOf', { n: d(String(w.beds.filter((b) => !b.admission).length)), total: d(String(w.beds.length)) }) }))} />
      {ward ? (free.length ? <Choice label={t('hospital.bed')} value={bedId} onChange={setBedId} options={free.map((b) => ({ key: b.id, label: b.label }))} /> : <Notice tone="warn">{t('hospital.noFreeBed')}</Notice>) : null}
      <Field label={t('hospital.admitReason')} value={reason} onChangeText={setReason} multiline />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Button title={t('hospital.admit')} loading={busy} disabled={!wardId || reason.trim().length < 5} onPress={() => onSave({ wardId, bedId: bedId ?? undefined, reason: reason.trim() })} />
        <Button title={t('common.cancel')} kind="secondary" onPress={onCancel} />
      </View>
    </View>
  );
}
