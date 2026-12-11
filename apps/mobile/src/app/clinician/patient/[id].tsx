import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, TextInput, View } from 'react-native';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import type { Profile, RecordSection } from '@/lib/queries';
import { Avatar, Button, Card, Chip, colors, ErrorView, Field, Icon, Loading, Screen, StatusTabs, Text } from '@/ui';
import { initialsOf } from '@/features/names';
import { VaccinationPanel, VitalsPanel, VitalsSummary } from '@/features/ClinicalHealth';
import { Timeline, type TimelineEvent } from '@/features/access';
import { clinicianMe } from '@/features/clinician';

type ChartTab = 'summary' | 'timeline' | 'vitals' | 'vax' | 'record';
import { DiseaseForm, ImagingForm, LabOrderForm, OrderNotice, OrdersSummary, PrescribeForm, ReferralForm } from '@/features/OrderForms';

const ENTRY_SECTIONS: [string, string][] = [
  ['CONSULTATION_NOTE', 'Consultation notes'], ['PAST_MEDICAL', 'Past medical history'], ['DRUG_HISTORY', 'Drug history'],
  ['ALLERGIES', 'Allergies'], ['LAB_RESULTS', 'Lab results'], ['VACCINATIONS', 'Vaccinations'], ['DOCUMENTS', 'Letters and documents'],
];

/** A patient's record for clinicians. Needs a care relationship, or emergency access with a reason (audited). */
export default function ClinicianPatient() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const { tc, date, d } = useLang();
  const q = useQuery({ queryKey: ['clinician', 'patient', id], queryFn: () => api<{ profile: Profile; record: RecordSection[] }>(`/clinician/patients/${id}`), retry: false });
  const needsGlass = q.error instanceof ApiError && q.error.status === 403;
  const [open, setOpen] = useState<string | null>(null);
  const [tab, setTab] = useState<ChartTab>('summary');
  const me = useQuery(clinicianMe);
  // Prescribing, tests, scans and referrals are for doctors (enforced by the server too).
  const isDoctor = me.data?.role === 'DOCTOR';
  const [mode, setMode] = useState<'none' | 'entry' | 'message' | 'rx' | 'lab' | 'refer' | 'scan' | 'disease'>('none');
  const [sent, setSent] = useState<string | null>(null);
  const done = (msg: string) => { setSent(msg); setMode('none'); };

  if (needsGlass) return <BreakGlass id={id} onDone={() => void q.refetch()} />;
  const p = q.data?.profile;
  return (
    <Screen back maxWidth={1120}>
      {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
      {p ? (
        <>
          <Card style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Avatar initials={initialsOf(tc(p.fullName))} size={52} gradient={[colors.headerFrom, colors.headerTo]} />
              <View style={{ flex: 1 }}>
                <Text variant="h2">{tc(p.fullName)}</Text>
                <Text variant="small" color={colors.muted}>{date(p.dateOfBirth)} · {d(`${p.age}`)} · {d(p.khsId)}</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {p.bloodType ? <Chip label={`${t('emergency.blood')} ${p.bloodType}`} tone="BAD" /> : null}
              {p.allergies.map((a) => <Chip key={a} label={tc(a)} tone="WARN" />)}
              {p.conditions.map((c) => <Chip key={c} label={tc(c)} />)}
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button title={t('clinician.call')} kind="secondary" small icon={<Icon name="phone" color={colors.primary} size={16} />} onPress={() => p.phone && void Linking.openURL(`tel:${p.phone}`)} />
              <Button title={t('clinician.message')} kind="secondary" small icon={<Icon name="message" color={colors.primary} size={16} />} onPress={() => setMode(mode === 'message' ? 'none' : 'message')} />
              <Button title={t('clinician.video')} kind="secondary" small icon={<Icon name="video" color={colors.primary} size={16} />} />
            </View>
          </Card>
          {mode === 'message' ? <MessageBox id={id} onDone={() => setMode('none')} /> : null}
          {sent ? <OrderNotice text={sent} /> : null}
          {mode === 'rx' ? <PrescribeForm patientId={id} onDone={done} onCancel={() => setMode('none')} /> : null}
          {mode === 'lab' ? <LabOrderForm patientId={id} onDone={done} onCancel={() => setMode('none')} /> : null}
          {mode === 'scan' ? <ImagingForm patientId={id} female={p.sex === 'Female'} onDone={done} onCancel={() => setMode('none')} /> : null}
          {mode === 'disease' ? <DiseaseForm patientId={id} onDone={done} onCancel={() => setMode('none')} /> : null}
          {mode === 'refer' ? <ReferralForm patientId={id} onDone={done} onCancel={() => setMode('none')} /> : null}
          {mode === 'entry' ? <EntryForm id={id} onDone={() => { setMode('none'); void q.refetch(); }} /> : null}
          {mode === 'none' || mode === 'message' ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {isDoctor ? (
                <>
                  <Button title={t('orders.prescribe')} onPress={() => { setSent(null); setMode('rx'); }} icon={<Icon name="pill" color={colors.white} size={18} />} />
                  <Button title={t('orders.orderTests')} onPress={() => { setSent(null); setMode('lab'); }} icon={<Icon name="flask" color={colors.white} size={18} />} />
                  <Button title={t('orders.orderImaging')} onPress={() => { setSent(null); setMode('scan'); }} icon={<Icon name="xray" color={colors.white} size={18} />} />
                  <Button title={t('orders.refer')} onPress={() => { setSent(null); setMode('refer'); }} icon={<Icon name="forward" color={colors.white} size={18} />} />
                </>
              ) : null}
              <Button title={t('record.addEntry')} kind="secondary" onPress={() => { setSent(null); setMode('entry'); }} />
              <Button title={t('orders.reportDisease')} kind="secondary" onPress={() => { setSent(null); setMode('disease'); }} />
            </View>
          ) : null}
          <StatusTabs<ChartTab> value={tab} onChange={setTab} options={[
            { key: 'summary', label: t('chart.summary') },
            { key: 'timeline', label: t('timeline.short') },
            { key: 'vitals', label: t('chart.measurements') },
            { key: 'vax', label: t('vax.title') },
            { key: 'record', label: t('record.title') },
          ]} />
          {tab === 'summary' ? (
            <>
              <VitalsSummary id={id} onOpen={() => setTab('vitals')} />
              <OrdersSummary patientId={id} />
            </>
          ) : null}
          {tab === 'timeline' ? <PatientTimeline id={id} /> : null}
          {tab === 'vitals' ? <VitalsPanel id={id} /> : null}
          {tab === 'vax' ? <VaccinationPanel id={id} /> : null}
          {tab === 'record' ? q.data?.record.map((s) => (
            <Card key={s.id} style={{ gap: 8 }}>
              <Pressable onPress={() => setOpen(open === s.id ? null : s.id)} accessibilityRole="button" accessibilityState={{ expanded: open === s.id }} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 32 }}>
                <Text variant="bodyStrong" style={{ flex: 1 }}>{tc(s.label)}</Text>
                <Text variant="smallStrong" color={colors.muted}>{d(String(s.count))}</Text>
              </Pressable>
              {open === s.id
                ? s.items.map((it, i) =>
                    it.heading ? (
                      <Text key={`h${i}`} variant="overline" color={colors.muted}>{tc(it.heading)}</Text>
                    ) : (
                      <View key={it.id} style={{ gap: 2, paddingVertical: 6, borderTopWidth: 1, borderTopColor: colors.border2 }}>
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                          <Text variant="smallStrong" style={{ flex: 1 }}>{tc(it.title)}</Text>
                          {it.chip ? <Chip label={tc(it.chip)} tone={it.tone} /> : null}
                        </View>
                        {it.meta ? <Text variant="caption" color={colors.muted}>{tc(it.meta)}</Text> : null}
                        {it.body ? <Text variant="small" color={colors.textSoft}>{tc(it.body)}</Text> : null}
                      </View>
                    ),
                  )
                : null}
            </Card>
          )) : null}
        </>
      ) : null}
    </Screen>
  );
}

function BreakGlass({ id, onDone }: { id: string; onDone: () => void }) {
  const t = useT();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const go = async () => {
    setBusy(true);
    setError(null);
    try {
      await api(`/clinician/patients/${id}/break-glass`, { method: 'POST', body: { reason } });
      onDone();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Screen back title={t('clinician.breakGlass')}>
      <View style={{ flexDirection: 'row', gap: 10, padding: 14, borderRadius: 14, backgroundColor: colors.warnBg }}>
        <Icon name="lock" color={colors.warnFg} />
        <Text color={colors.warnFg} style={{ flex: 1 }}>{t('clinician.breakGlassNote')}</Text>
      </View>
      <Field label={t('clinician.breakGlassReason')} value={reason} onChangeText={setReason} multiline placeholder={t('clinician.breakGlassPlaceholder')} />
      {error ? <Text color={colors.emergency}>{error}</Text> : null}
      <Button title={t('clinician.breakGlassButton')} kind="danger" disabled={reason.trim().length < 10} loading={busy} onPress={() => void go()} full />
    </Screen>
  );
}

function EntryForm({ id, onDone }: { id: string; onDone: () => void }) {
  const t = useT();
  const { tc } = useLang();
  const [section, setSection] = useState('CONSULTATION_NOTE');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await api(`/clinician/patients/${id}/entries`, { method: 'POST', body: { section, title, body: body || undefined } });
      onDone();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card style={{ gap: 10 }}>
      <Text variant="title">{t('record.addEntry')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {ENTRY_SECTIONS.map(([k, label]) => (
          <Pressable key={k} onPress={() => setSection(k)} accessibilityRole="radio" accessibilityState={{ checked: section === k }}
            style={{ paddingHorizontal: 10, minHeight: 34, justifyContent: 'center', borderRadius: 17, borderWidth: 1.5, borderColor: section === k ? colors.primary : colors.border, backgroundColor: section === k ? colors.primaryTint : colors.white }}>
            <Text variant="caption" weight={600}>{tc(label)}</Text>
          </Pressable>
        ))}
      </View>
      <Field label={t('clinician.entryTitle')} value={title} onChangeText={setTitle} />
      <TextInput value={body} onChangeText={setBody} multiline placeholder={t('clinician.entryBody')} accessibilityLabel={t('clinician.entryBody')}
        style={{ minHeight: 110, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.white, padding: 12, fontSize: 16, textAlignVertical: 'top' }} />
      <Text variant="small" color={colors.muted}>{t('record.patientsRead')}</Text>
      {error ? <Text color={colors.emergency}>{error}</Text> : null}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button title={t('common.save')} small disabled={title.trim().length < 2} loading={busy} onPress={() => void save()} />
        <Button title={t('common.cancel')} kind="secondary" small onPress={onDone} />
      </View>
    </Card>
  );
}

function MessageBox({ id, onDone }: { id: string; onDone: () => void }) {
  const t = useT();
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [sentAs, setSentAs] = useState<string | null>(null);
  const send = async () => {
    setBusy(true);
    try {
      const r = await api<{ sentAs: string }>(`/clinician/patients/${id}/message`, { method: 'POST', body: { body } });
      setSentAs(r.sentAs);
      setBody('');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card style={{ gap: 10 }}>
      {sentAs ? <Text color={colors.primary}>{t('messages.sentAs', { facility: sentAs })}</Text> : null}
      <Pressable onPress={() => setBody(t('clinician.quickReady'))}><Chip label={t('clinician.quickReady')} tone="INFO" /></Pressable>
      <TextInput value={body} onChangeText={setBody} multiline placeholder={t('messages.write')} accessibilityLabel={t('messages.write')}
        style={{ minHeight: 80, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.white, padding: 12, fontSize: 16, textAlignVertical: 'top' }} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button title={t('common.send')} small disabled={!body.trim()} loading={busy} onPress={() => void send()} />
        <Button title={t('common.close')} kind="secondary" small onPress={onDone} />
      </View>
    </Card>
  );
}

function PatientTimeline({ id }: { id: string }) {
  const q = useQuery({ queryKey: ['clinician', 'timeline', id], queryFn: () => api<TimelineEvent[]>(`/clinician/patients/${id}/timeline`) });
  if (q.isLoading) return <Loading />;
  if (q.isError) return <ErrorView onRetry={() => void q.refetch()} />;
  return <Timeline events={q.data ?? []} />;
}
