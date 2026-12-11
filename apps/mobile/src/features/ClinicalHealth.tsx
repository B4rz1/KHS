import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { Button, Card, colors, Field, Loading, Notice, Text, useLayout } from '@/ui';
import type { Dose, HealthSummary } from './health';
import { MeasurementCharts, VaccinationProgress, VaccinationSchedule } from './HealthViews';
import { HealthGlance } from './PatientDashboard';

export const clinicianHealth = (id: string) => ({ queryKey: ['clinician', 'health', id], queryFn: () => api<HealthSummary>(`/clinician/patients/${id}/health`) });

const FIELDS: { code: string; key: string }[] = [
  { code: 'BP_SYS', key: 'health.systolic' }, { code: 'BP_DIA', key: 'health.diastolic' }, { code: 'PULSE', key: 'health.pulse' },
  { code: 'SPO2', key: 'health.spo2' }, { code: 'TEMP', key: 'health.temp' }, { code: 'WEIGHT', key: 'health.weight' },
  { code: 'HEIGHT', key: 'health.height' }, { code: 'GLUCOSE', key: 'health.glucose' }, { code: 'HBA1C', key: 'health.hba1c' }, { code: 'CHOLESTEROL', key: 'health.cholesterol' },
];

/** Headline measurements for the chart summary. */
export function VitalsSummary({ id, onOpen }: { id: string; onOpen: () => void }) {
  const q = useQuery(clinicianHealth(id));
  return q.data ? <HealthGlance h={q.data} onPress={onOpen} /> : null;
}

/** Record a set of measurements taken now, then show every trend. */
export function VitalsPanel({ id }: { id: string }) {
  const t = useT();
  const { size } = useLayout();
  const qc = useQueryClient();
  const q = useQuery(clinicianHealth(id));
  const [vals, setVals] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    setBusy(true); setError(null); setMsg(null);
    try {
      const values = Object.fromEntries(Object.entries(vals).filter(([, v]) => v.trim()).map(([k, v]) => [k, Number(v.replace(',', '.'))]));
      await api(`/clinician/patients/${id}/observations`, { method: 'POST', body: { values } });
      setVals({});
      setMsg(t('health.saved'));
      await qc.invalidateQueries({ queryKey: ['clinician', 'health', id] });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally { setBusy(false); }
  };
  const cols = size === 'phone' ? 2 : 5;
  return (
    <View style={{ gap: 16 }}>
      <Card style={{ gap: 12 }}>
        <Text variant="h3">{t('health.recordNow')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {FIELDS.map((f) => (
            <View key={f.code} style={{ flexBasis: `${100 / cols - 3}%`, flexGrow: 1 }}>
              <Field label={`${t(f.key)} (${q.data?.ranges[f.code]?.unit ?? ''})`} value={vals[f.code] ?? ''} onChangeText={(v) => setVals({ ...vals, [f.code]: v.replace(/[^0-9.,]/g, '') })} keyboardType="decimal-pad" />
            </View>
          ))}
        </View>
        {msg ? <Notice tone="ok">{msg}</Notice> : null}
        {error ? <Text color={colors.emergency}>{error}</Text> : null}
        <Button title={t('health.save')} loading={busy} disabled={!Object.values(vals).some((v) => v.trim())} onPress={() => void save()} />
      </Card>
      {q.isLoading ? <Loading /> : q.data ? <MeasurementCharts h={q.data} /> : null}
    </View>
  );
}

/** The schedule with a "Record dose" action for doses not yet given. */
export function VaccinationPanel({ id }: { id: string }) {
  const t = useT();
  const { tc, d } = useLang();
  const qc = useQueryClient();
  const q = useQuery(clinicianHealth(id));
  const [giving, setGiving] = useState<Dose | null>(null);
  const [batch, setBatch] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const v = q.data?.vaccinations;
  const give = async () => {
    if (!giving) return;
    setBusy(true); setError(null);
    try {
      await api(`/clinician/patients/${id}/immunisations`, { method: 'POST', body: { vaccine: giving.vaccine, dose: giving.dose, batchNo: batch.trim() || undefined } });
      setGiving(null); setBatch('');
      await qc.invalidateQueries({ queryKey: ['clinician', 'health', id] });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally { setBusy(false); }
  };
  if (q.isLoading) return <Loading />;
  if (!v) return null;
  return (
    <View style={{ gap: 12 }}>
      <VaccinationProgress counts={v.counts} />
      {!v.applies ? <Notice tone="info">{t('vax.olderPatient')}</Notice> : null}
      {giving ? (
        <Card accent={colors.primary} style={{ gap: 10 }}>
          <Text variant="h3">{t('vax.recordDose')}: {tc(giving.name)} · {t('vax.doseN', { n: d(String(giving.dose)) })}</Text>
          <Field label={t('medcheck.batch')} hint={t('vax.batchHint')} value={batch} onChangeText={setBatch} autoCapitalize="characters" />
          {error ? <Text color={colors.emergency}>{error}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title={t('vax.confirmGiven')} loading={busy} onPress={() => void give()} />
            <Button title={t('common.cancel')} kind="secondary" onPress={() => setGiving(null)} />
          </View>
        </Card>
      ) : null}
      <VaccinationSchedule doses={v.doses} action={(x) => x.status !== 'GIVEN' && x.status !== 'UPCOMING' ? <Button title={t('vax.recordDose')} small kind={x.status === 'OVERDUE' ? 'primary' : 'secondary'} onPress={() => { setError(null); setGiving(x); }} /> : null} />
    </View>
  );
}
