import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { Button, Card, Choice, colors, ErrorView, Field, Loading, Notice, Screen, SummaryList, Tag, Text, useLayout } from '@/ui';
import type { LabOrder, LabResult } from '@/features/lab';

const FLAGS: LabResult['flag'][] = ['NORMAL', 'LOW', 'HIGH', 'ABNORMAL'];

/** One lab order: record the sample, enter results, and send them to the patient's record. */
export default function LabOrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const { tc, date, dateTime, d } = useLang();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['lab', 'order', id], queryFn: () => api<LabOrder>(`/lab/orders/${id}`) });
  const o = q.data;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    await qc.invalidateQueries({ queryKey: ['lab'] });
  };
  const sample = async () => {
    setBusy(true);
    setError(null);
    try {
      await api(`/lab/orders/${id}/sample`, { method: 'POST' });
      await refresh();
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
              <Tag label={t(`lab.status${o.status}`)} tone={o.status === 'RESULTED' ? 'OK' : 'INFO'} />
            </View>
            <Text variant="h1" accessibilityRole="header">{t('lab.order')} {d(o.reference)}</Text>
          </View>
          <SummaryList
            rows={[
              { label: t('lab.patient'), value: tc(o.patient.fullName) },
              { label: t('home.khsNumber'), value: d(o.patient.khsId) },
              { label: t('profile.dateOfBirth'), value: date(`${o.patient.dateOfBirth}T00:00:00.000Z`) },
              { label: t('lab.tests'), value: o.tests.map((x) => tc(x)).join(', ') },
              { label: t('lab.requestedBy'), value: `${tc(o.orderedBy)}${o.from ? `, ${tc(o.from)}` : ''}` },
              { label: t('lab.requestedOn'), value: dateTime(o.createdAt) },
              ...(o.sampleTakenAt ? [{ label: t('lab.sampleTakenAt'), value: dateTime(o.sampleTakenAt) }] : []),
            ]}
          />
          {o.clinicalNotes ? <Notice tone="info" title={t('lab.clinicalNotes')}>{tc(o.clinicalNotes)}</Notice> : null}
          {error ? <Text color={colors.emergency}>{error}</Text> : null}
          {o.status === 'ORDERED' ? (
            <Card style={{ gap: 10 }}>
              <Text variant="h3">{t('lab.step1')}</Text>
              <Text color={colors.muted}>{t('lab.step1Text')}</Text>
              <Button title={t('lab.markSample')} loading={busy} onPress={() => void sample()} />
            </Card>
          ) : null}
          {o.status === 'SAMPLE_TAKEN' ? <ResultsForm o={o} onDone={() => void refresh()} /> : null}
          {o.status === 'RESULTED' && o.results ? (
            <Card style={{ gap: 10 }}>
              <Text variant="h3">{t('lab.results')}</Text>
              {o.results.map((r, i) => (
                <View key={i} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                  <Text variant="bodyStrong" style={{ flex: 1, minWidth: 160 }}>{tc(r.test)}</Text>
                  <Text>{d(r.value)}{r.unit ? ` ${r.unit}` : ''}</Text>
                  {r.range ? <Text variant="small" color={colors.muted}>({t('lab.range')} {d(r.range)})</Text> : null}
                  <Tag label={t(`lab.flag${r.flag}`)} tone={r.flag === 'NORMAL' ? 'OK' : 'BAD'} />
                </View>
              ))}
              {o.resultComment ? <Text color={colors.muted}>{tc(o.resultComment)}</Text> : null}
              <Text variant="small" color={colors.muted}>{t('lab.sentAt')} {o.resultedAt ? dateTime(o.resultedAt) : ''}</Text>
            </Card>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

function ResultsForm({ o, onDone }: { o: LabOrder; onDone: () => void }) {
  const t = useT();
  const { tc } = useLang();
  const { wide } = useLayout();
  const [rows, setRows] = useState<LabResult[]>([]);
  const [comment, setComment] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setRows(o.tests.map((test) => ({ test, value: '', unit: '', range: '', flag: 'NORMAL' }))), [o.id]);
  const set = (i: number, patch: Partial<LabResult>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const complete = rows.length > 0 && rows.every((r) => r.value.trim());
  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      await api(`/lab/orders/${o.id}/results`, { method: 'POST', body: { results: rows, comment: comment.trim() || undefined } });
      onDone();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
      setConfirm(false);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card style={{ gap: 16 }}>
      <Text variant="h3">{t('lab.step2')}</Text>
      {rows.map((r, i) => (
        <View key={r.test} style={{ gap: 10, paddingTop: i ? 16 : 0, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
          <Text variant="bodyStrong">{tc(r.test)}</Text>
          <View style={{ flexDirection: wide ? 'row' : 'column', gap: 10 }}>
            <View style={{ flex: 1 }}><Field label={t('lab.value')} value={r.value} onChangeText={(v) => set(i, { value: v })} /></View>
            <View style={{ flex: 1 }}><Field label={t('lab.unit')} value={r.unit} onChangeText={(v) => set(i, { unit: v })} placeholder="mmol/L" /></View>
            <View style={{ flex: 1 }}><Field label={t('lab.range')} value={r.range} onChangeText={(v) => set(i, { range: v })} placeholder="3.5–5.5" /></View>
          </View>
          <Choice<LabResult['flag']> label={t('lab.flag')} value={r.flag} onChange={(f) => set(i, { flag: f })} options={FLAGS.map((f) => ({ key: f, label: t(`lab.flag${f}`) }))} />
        </View>
      ))}
      <Field label={t('lab.comment')} hint={t('lab.commentHint')} value={comment} onChangeText={setComment} multiline />
      {error ? <Text color={colors.emergency}>{error}</Text> : null}
      {confirm ? (
        <View style={{ gap: 10 }}>
          <Notice tone="warn" title={t('lab.confirmTitle')}>{t('lab.confirmText')}</Notice>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <Button title={t('lab.send')} loading={busy} onPress={() => void send()} />
            <Button title={t('common.cancel')} kind="secondary" onPress={() => setConfirm(false)} />
          </View>
        </View>
      ) : (
        <Button title={t('lab.check')} disabled={!complete} onPress={() => setConfirm(true)} />
      )}
    </Card>
  );
}
