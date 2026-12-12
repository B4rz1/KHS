import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { Button, Card, Choice, colors, Icon, ErrorView, Field, Loading, Notice, Screen, SummaryList, Tag, Text } from '@/ui';
import { ageOf } from '@/features/hospital';
import type { ImagingOrder } from '@/features/radiology';

/** One imaging request: book it, record the scan, write and send the report. */
export default function ImagingOrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const { tc, date, dateTime, d } = useLang();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['radiology', 'order', id], queryFn: () => api<ImagingOrder>(`/radiology/orders/${id}`) });
  const o = q.data;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const post = async (path: string, body: object) => {
    setBusy(true);
    setError(null);
    try {
      await api(`/radiology/orders/${id}/${path}`, { method: 'POST', body });
      await qc.invalidateQueries({ queryKey: ['radiology'] });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Screen back maxWidth={860}>
      {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
      {o ? (
        <>
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {o.priority === 'URGENT' ? <Tag label={t('orders.urgent')} tone="BAD" /> : <Tag label={t('orders.routine')} />}
              <Tag label={t(`radiology.status${o.status}`)} tone={o.status === 'REPORTED' ? 'OK' : 'INFO'} />
              {o.critical ? <Tag label={t('radiology.critical')} tone="BAD" /> : null}
            </View>
            <Text variant="h1" accessibilityRole="header">{t(`radiology.mod${o.modality}`)}: {tc(o.bodyPart)}</Text>
            <Text color={colors.muted}>{d(o.reference)}</Text>
          </View>
          <SummaryList rows={[
            { label: t('lab.patient'), value: `${tc(o.patient.fullName)} (${d(String(ageOf(o.patient.dateOfBirth)))}, ${t(o.patient.sex === 'Female' ? 'hospital.female' : 'hospital.male')})` },
            { label: t('home.khsNumber'), value: d(o.patient.khsId) },
            { label: t('profile.dateOfBirth'), value: date(`${o.patient.dateOfBirth}T00:00:00.000Z`) },
            { label: t('lab.requestedBy'), value: `${tc(o.orderedBy)}${o.from ? `, ${tc(o.from)}` : ''}` },
            { label: t('lab.requestedOn'), value: dateTime(o.createdAt) },
            { label: t('radiology.contrast'), value: o.contrast ? t('common.yes') : t('common.no'), strong: o.contrast },
            ...(o.pregnancyStatus ? [{ label: t('radiology.pregnancy'), value: t(`radiology.preg${o.pregnancyStatus}`), strong: o.pregnancyStatus !== 'NOT_APPLICABLE' && o.pregnancyStatus !== 'NOT_PREGNANT' }] : []),
            ...(o.scheduledAt ? [{ label: t('radiology.bookedFor'), value: dateTime(o.scheduledAt) }] : []),
            ...(o.performedAt ? [{ label: t('radiology.performedAt'), value: dateTime(o.performedAt) }] : []),
            ...(o.radiationDose ? [{ label: t('radiology.dose'), value: o.radiationDose }] : []),
          ]} />
          <Notice tone="info" title={t('radiology.question')}>{tc(o.clinicalQuestion)}</Notice>
          {o.status === 'PERFORMED' || o.status === 'REPORTED' ? (
            <Button title={t('viewer.openImages')} icon={<Icon name="xray" size={18} color={colors.white} />} onPress={() => router.push(`/radiology/viewer/${o.id}`)} />
          ) : null}
          {error ? <Text color={colors.emergency}>{error}</Text> : null}
          {o.status === 'ORDERED' || o.status === 'SCHEDULED' ? <BookAndPerform o={o} busy={busy} post={post} /> : null}
          {o.status === 'PERFORMED' ? <ReportForm busy={busy} post={post} /> : null}
          {o.status === 'REPORTED' ? (
            <Card accent={o.critical ? colors.emergency : colors.primary} style={{ gap: 10 }}>
              <Text variant="h3">{t('radiology.report')}</Text>
              <Text variant="bodyStrong">{t('radiology.findings')}</Text>
              <Text>{tc(o.findings ?? '')}</Text>
              <Text variant="bodyStrong">{t('radiology.impression')}</Text>
              <Text>{tc(o.impression ?? '')}</Text>
              <Text variant="small" color={colors.muted}>{o.reportedBy ? tc(o.reportedBy) : ''} · {o.reportedAt ? dateTime(o.reportedAt) : ''}</Text>
            </Card>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

function nextSlots(): { key: string; label: string }[] {
  // The next working days (Sunday to Thursday) at fixed times, Iraq time.
  const out: { key: string; label: string }[] = [];
  const now = new Date();
  for (let i = 0; out.length < 12 && i < 10; i++) {
    const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + i));
    const wd = day.getUTCDay();
    if (wd === 5 || wd === 6) continue;
    for (const h of [9, 11, 13]) {
      const at = new Date(day.getTime() + (h - 3) * 3600_000);
      if (at.getTime() > Date.now() + 30 * 60_000) out.push({ key: at.toISOString(), label: at.toISOString() });
    }
  }
  return out.slice(0, 9);
}

function BookAndPerform({ o, busy, post }: { o: ImagingOrder; busy: boolean; post: (p: string, b: object) => Promise<void> }) {
  const t = useT();
  const { dateTime } = useLang();
  const [at, setAt] = useState<string | null>(null);
  const [dose, setDose] = useState('');
  const ionising = ['XRAY', 'CT', 'FLUOROSCOPY', 'MAMMOGRAPHY'].includes(o.modality);
  return (
    <>
      <Card style={{ gap: 12 }}>
        <Text variant="h3">{o.status === 'SCHEDULED' ? t('radiology.rebook') : t('radiology.step1')}</Text>
        <Choice label={t('radiology.chooseTime')} value={at} onChange={setAt} options={nextSlots().map((s) => ({ key: s.key, label: dateTime(s.label) }))} />
        <Button title={t('radiology.book')} kind={o.status === 'SCHEDULED' ? 'secondary' : 'primary'} loading={busy} disabled={!at} onPress={() => void post('schedule', { at })} />
      </Card>
      <Card style={{ gap: 12 }}>
        <Text variant="h3">{t('radiology.step2')}</Text>
        <Text color={colors.muted}>{ionising ? t('radiology.step2Ionising') : t('radiology.step2Text')}</Text>
        {ionising ? <Field label={t('radiology.dose')} hint={t('radiology.doseHint')} value={dose} onChangeText={setDose} /> : null}
        <Button title={t('radiology.markDone')} loading={busy} onPress={() => void post('performed', { radiationDose: dose.trim() || undefined })} />
      </Card>
    </>
  );
}

function ReportForm({ busy, post }: { busy: boolean; post: (p: string, b: object) => Promise<void> }) {
  const t = useT();
  const [findings, setFindings] = useState('');
  const [impression, setImpression] = useState('');
  const [critical, setCritical] = useState<'no' | 'yes'>('no');
  const [confirm, setConfirm] = useState(false);
  return (
    <Card style={{ gap: 14 }}>
      <Text variant="h3">{t('radiology.step3')}</Text>
      <Field label={t('radiology.findings')} value={findings} onChangeText={setFindings} multiline />
      <Field label={t('radiology.impression')} hint={t('radiology.impressionHint')} value={impression} onChangeText={setImpression} multiline />
      <Choice label={t('radiology.isCritical')} value={critical} onChange={setCritical} options={[{ key: 'no', label: t('common.no') }, { key: 'yes', label: t('radiology.criticalYes') }]} />
      {confirm ? (
        <View style={{ gap: 10 }}>
          <Notice tone={critical === 'yes' ? 'danger' : 'warn'} title={t('lab.confirmTitle')}>{critical === 'yes' ? t('radiology.confirmCritical') : t('radiology.confirmText')}</Notice>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <Button title={t('radiology.sendReport')} kind={critical === 'yes' ? 'danger' : 'primary'} loading={busy} onPress={() => void post('report', { findings: findings.trim(), impression: impression.trim(), critical: critical === 'yes' })} />
            <Button title={t('common.cancel')} kind="secondary" onPress={() => setConfirm(false)} />
          </View>
        </View>
      ) : (
        <Button title={t('lab.check')} disabled={findings.trim().length < 10 || impression.trim().length < 3} onPress={() => setConfirm(true)} />
      )}
    </Card>
  );
}
