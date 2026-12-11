import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { Button, Card, Choice, colors, ErrorView, Loading, Meter, PressableScale, Screen, Stat, StatGrid, Tag, Text } from '@/ui';
import { ageOf, hospitalSummary, wardsQuery, type AdmissionV, type WardV } from '@/features/hospital';
import { NoteForm } from './emergency';

/** Wards and beds: who is in which bed, for how long, and discharge with a summary. */
export default function Wards() {
  const t = useT();
  const { tc, d } = useLang();
  const summary = useQuery(hospitalSummary);
  const wards = useQuery(wardsQuery);
  const s = summary.data;
  return (
    <Screen back maxWidth={1180} refreshing={wards.isRefetching} onRefresh={() => { void wards.refetch(); void summary.refetch(); }}>
      <View style={{ gap: 4 }}>
        <Text color={colors.muted}>{s ? tc(s.hospital.name) : ''}</Text>
        <Text variant="h1" accessibilityRole="header">{t('hospital.wardsTitle')}</Text>
      </View>
      {s ? (
        <StatGrid>
          <Stat label={t('hospital.bedsOccupied')} value={`${d(String(s.occupied))} / ${d(String(s.beds))}`} hint={t('hospital.occupancy', { n: d(String(s.beds ? Math.round((s.occupied / s.beds) * 100) : 0)) })} />
          <Stat label={t('hospital.freeBeds')} value={d(String(s.free))} tone={s.free < 3 ? 'bad' : 'good'} />
          <Stat label={t('hospital.admitted24')} value={d(String(s.admittedToday))} />
          <Stat label={t('hospital.discharged24')} value={d(String(s.dischargedToday))} />
        </StatGrid>
      ) : null}
      {wards.isLoading ? <Loading /> : wards.isError ? <ErrorView onRetry={() => void wards.refetch()} /> : null}
      {wards.data?.map((w) => <WardCard key={w.id} w={w} all={wards.data ?? []} />)}
    </Screen>
  );
}

function WardCard({ w, all }: { w: WardV; all: WardV[] }) {
  const t = useT();
  const { tc, d } = useLang();
  const [open, setOpen] = useState<string | null>(null);
  const used = w.beds.filter((b) => b.admission).length;
  const selected = w.beds.find((b) => b.admission?.id === open)?.admission ?? w.waitingForBed.find((a) => a.id === open) ?? null;
  return (
    <Card style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ gap: 2 }}>
          <Text variant="h3">{tc(w.name)}</Text>
          <Text variant="small" color={colors.muted}>{tc(w.specialty)}</Text>
        </View>
        <Text variant="bodyStrong">{t('hospital.bedsUsed', { n: d(String(used)), total: d(String(w.beds.length)) })}</Text>
      </View>
      <Meter value={used} max={w.beds.length} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {w.beds.map((b) => {
          const a = b.admission;
          const on = a && a.id === open;
          return (
            <PressableScale key={b.id} disabled={!a} onPress={() => a && setOpen(on ? null : a.id)} accessibilityRole="button" accessibilityLabel={`${t('hospital.bed')} ${b.label}: ${a ? a.patient.fullName : t('hospital.free')}`}
              style={{ width: 132, minHeight: 76, padding: 12, borderRadius: 14, borderWidth: 2, borderColor: on ? colors.link : a ? colors.border : colors.okBg, backgroundColor: a ? colors.white : colors.okBg, gap: 2 }}>
              <Text variant="caption" weight={700} color={colors.muted}>{t('hospital.bed')} {b.label}</Text>
              {a ? (
                <>
                  <Text variant="smallStrong" numberOfLines={1}>{tc(a.patient.fullName)}</Text>
                  <Text variant="caption" color={colors.muted}>{t('hospital.dayN', { n: d(String(a.days + 1)) })}</Text>
                </>
              ) : <Text variant="smallStrong" color={colors.okFg}>{t('hospital.free')}</Text>}
            </PressableScale>
          );
        })}
      </View>
      {w.waitingForBed.length ? (
        <View style={{ gap: 6 }}>
          <Text variant="bodyStrong" color={colors.emergency}>{t('hospital.waitingForBed')}</Text>
          {w.waitingForBed.map((a) => (
            <PressableScale key={a.id} onPress={() => setOpen(open === a.id ? null : a.id)} accessibilityRole="button" style={{ padding: 12, borderRadius: 14, borderWidth: 1, borderColor: colors.border }}>
              <Text variant="smallStrong">{tc(a.patient.fullName)} · {tc(a.reason)}</Text>
            </PressableScale>
          ))}
        </View>
      ) : null}
      {selected ? <AdmissionPanel a={selected} ward={w} all={all} onClose={() => setOpen(null)} /> : null}
    </Card>
  );
}

function AdmissionPanel({ a, ward, all, onClose }: { a: AdmissionV; ward: WardV; all: WardV[]; onClose: () => void }) {
  const t = useT();
  const { tc, d, date } = useLang();
  const qc = useQueryClient();
  const [mode, setMode] = useState<'none' | 'discharge' | 'move'>('none');
  const [bed, setBed] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const act = async (path: string, body: object) => {
    setBusy(true);
    setError(null);
    try {
      await api(`/hospital/admissions/${a.id}/${path}`, { method: 'POST', body });
      await qc.invalidateQueries({ queryKey: ['hospital'] });
      onClose();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };
  const freeBeds = all.flatMap((w) => w.beds.filter((b) => !b.admission).map((b) => ({ key: b.id, label: `${tc(w.name)} · ${b.label}` })));
  return (
    <View style={{ gap: 10, padding: 16, borderRadius: 16, backgroundColor: colors.bgMid, borderWidth: 1, borderColor: colors.border }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <Text variant="h3">{tc(a.patient.fullName)}</Text>
        <Text color={colors.muted}>{d(String(ageOf(a.patient.dateOfBirth)))} · {d(a.patient.khsId)}</Text>
        {a.patient.bloodType ? <Tag label={a.patient.bloodType} tone="BAD" /> : null}
        <Tag label={t(`hospital.source${a.source}`)} tone="INFO" />
      </View>
      <Text variant="bodyStrong">{tc(a.reason)}</Text>
      <Text variant="small" color={colors.muted}>{t('hospital.admittedOn')} {date(a.admittedAt)} · {t('hospital.dayN', { n: d(String(a.days + 1)) })}{a.attending ? ` · ${tc(a.attending)}` : ''} · {d(a.reference)}</Text>
      {error ? <Text color={colors.emergency}>{error}</Text> : null}
      {mode === 'none' ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Button title={t('hospital.openRecord')} small onPress={() => router.push(`/clinician/patient/${a.patient.id}`)} />
          <Button title={t('hospital.moveBed')} small kind="secondary" onPress={() => setMode('move')} />
          <Button title={t('hospital.discharge')} small kind="secondary" onPress={() => setMode('discharge')} />
          <Button title={t('common.close')} small kind="ghost" onPress={onClose} />
        </View>
      ) : null}
      {mode === 'move' ? (
        <View style={{ gap: 10 }}>
          <Choice label={t('hospital.newBed')} value={bed} onChange={setBed} options={freeBeds} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title={t('hospital.moveBed')} loading={busy} disabled={!bed} onPress={() => void act('move', { bedId: bed })} />
            <Button title={t('common.cancel')} kind="secondary" onPress={() => setMode('none')} />
          </View>
        </View>
      ) : null}
      {mode === 'discharge' ? <NoteForm label={t('hospital.dischargeSummary')} hint={t('hospital.dischargeSummaryHint', { ward: ward.name })} min={20} cta={t('hospital.dischargePatient')} busy={busy} onSave={(summary) => void act('discharge', { summary })} onCancel={() => setMode('none')} /> : null}
    </View>
  );
}
