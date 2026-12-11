import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { Button, Card, Choice, colors, Field, Loading, Notice, Tag, Text, useLayout } from '@/ui';

interface Place { id: string; name: string; typeLabel: string; sector: string; city: string }
const directory = (kind: 'pharmacy' | 'lab' | 'hospital' | 'imaging') => ({ queryKey: ['clinician', 'directory', kind], queryFn: () => api<Place[]>(`/clinician/directory?kind=${kind}`), staleTime: 10 * 60_000 });

const COMMON_TESTS = ['Full blood count', 'HbA1c', 'Fasting glucose', 'Kidney function (U&E)', 'Liver function', 'Cholesterol (total)', 'Thyroid (TSH)', 'Urine analysis'];
const SPECIALTIES = ['Cardiology', 'Endocrinology', 'General surgery', 'Obstetrics and gynaecology', 'Orthopaedics', 'Paediatrics', 'Neurology', 'Ophthalmology'];

function useSubmit(patientId: string, onDone: (msg: string) => void) {
  const t = useT();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (fn: () => Promise<string>) => {
    setBusy(true);
    setError(null);
    try {
      const msg = await fn();
      await qc.invalidateQueries({ queryKey: ['clinician', 'orders', patientId] });
      await qc.invalidateQueries({ queryKey: ['clinician', 'patient', patientId] });
      onDone(msg);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}

function PlacePicker({ kind, label, value, onChange }: { kind: 'pharmacy' | 'lab' | 'hospital' | 'imaging'; label: string; value: string | null; onChange: (id: string) => void }) {
  const { tc } = useLang();
  const q = useQuery(directory(kind));
  if (q.isLoading) return <Loading />;
  return <Choice label={label} value={value} onChange={onChange} options={(q.data ?? []).map((p) => ({ key: p.id, label: tc(p.name), hint: `${tc(p.typeLabel)} · ${tc(p.city)}` }))} />;
}

function Actions({ busy, disabled, submit, onCancel, title }: { busy: boolean; disabled: boolean; submit: () => void; onCancel: () => void; title: string }) {
  const t = useT();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      <Button title={title} loading={busy} disabled={disabled} onPress={submit} />
      <Button title={t('common.cancel')} kind="secondary" onPress={onCancel} />
    </View>
  );
}

/** Electronic prescription, sent straight to a pharmacy. */
export function PrescribeForm({ patientId, onDone, onCancel }: { patientId: string; onDone: (msg: string) => void; onCancel: () => void }) {
  const t = useT();
  const { wide } = useLayout();
  const [meds, setMeds] = useState([{ name: '', dose: '', quantity: '', instructions: '' }]);
  const [pharmacyId, setPharmacyId] = useState<string | null>(null);
  const s = useSubmit(patientId, onDone);
  const set = (i: number, k: string, v: string) => setMeds((m) => m.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const ok = pharmacyId && meds.every((m) => m.name.trim().length > 1 && m.dose.trim() && m.quantity.trim());
  return (
    <Card style={{ gap: 14 }} accent={colors.primary}>
      <Text variant="h3">{t('orders.prescribe')}</Text>
      {meds.map((m, i) => (
        <View key={i} style={{ gap: 10, paddingTop: i ? 14 : 0, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
          <Field label={t('orders.medicine')} hint={t('orders.medicineHint')} value={m.name} onChangeText={(v) => set(i, 'name', v)} />
          <View style={{ flexDirection: wide ? 'row' : 'column', gap: 10 }}>
            <View style={{ flex: 1 }}><Field label={t('orders.dose')} value={m.dose} onChangeText={(v) => set(i, 'dose', v)} placeholder={t('orders.dosePlaceholder')} /></View>
            <View style={{ flex: 1 }}><Field label={t('orders.quantity')} value={m.quantity} onChangeText={(v) => set(i, 'quantity', v)} placeholder={t('orders.quantityPlaceholder')} /></View>
          </View>
          <Field label={t('orders.instructions')} value={m.instructions} onChangeText={(v) => set(i, 'instructions', v)} />
          {meds.length > 1 ? <Button title={t('orders.removeMedicine')} kind="ghost" small onPress={() => setMeds((x) => x.filter((_, j) => j !== i))} /> : null}
        </View>
      ))}
      {meds.length < 10 ? <Button title={t('orders.addMedicine')} kind="ghost" small onPress={() => setMeds((x) => [...x, { name: '', dose: '', quantity: '', instructions: '' }])} /> : null}
      <PlacePicker kind="pharmacy" label={t('orders.pharmacy')} value={pharmacyId} onChange={setPharmacyId} />
      {s.error ? <Text color={colors.emergency}>{s.error}</Text> : null}
      <Actions title={t('orders.sendPrescription')} busy={s.busy} disabled={!ok} onCancel={onCancel}
        submit={() => void s.run(async () => {
          const r = await api<{ pharmacy: string }>(`/clinician/patients/${patientId}/prescriptions`, { method: 'POST', body: { pharmacyId, medicines: meds.map((m) => ({ name: m.name.trim(), dose: m.dose.trim(), quantity: m.quantity.trim(), instructions: m.instructions.trim() || undefined })) } });
          return t('orders.sentTo', { place: r.pharmacy });
        })} />
    </Card>
  );
}

/** Laboratory test request. */
export function LabOrderForm({ patientId, onDone, onCancel }: { patientId: string; onDone: (msg: string) => void; onCancel: () => void }) {
  const t = useT();
  const { tc } = useLang();
  const [tests, setTests] = useState<string[]>([]);
  const [other, setOther] = useState('');
  const [labId, setLabId] = useState<string | null>(null);
  const [priority, setPriority] = useState<'ROUTINE' | 'URGENT'>('ROUTINE');
  const [notes, setNotes] = useState('');
  const s = useSubmit(patientId, onDone);
  const all = [...tests, ...other.split(',').map((x) => x.trim()).filter(Boolean)];
  const toggle = (x: string) => setTests((ts) => (ts.includes(x) ? ts.filter((y) => y !== x) : [...ts, x]));
  return (
    <Card style={{ gap: 14 }} accent={colors.link}>
      <Text variant="h3">{t('orders.orderTests')}</Text>
      <View style={{ gap: 8 }}>
        <Text variant="bodyStrong">{t('orders.tests')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {COMMON_TESTS.map((x) => {
            const on = tests.includes(x);
            return <Button key={x} title={`${on ? '✓ ' : ''}${tc(x)}`} kind={on ? 'primary' : 'secondary'} small onPress={() => toggle(x)} />;
          })}
        </View>
      </View>
      <Field label={t('orders.otherTests')} hint={t('orders.otherTestsHint')} value={other} onChangeText={setOther} />
      <Choice label={t('orders.priority')} value={priority} onChange={setPriority} options={[{ key: 'ROUTINE', label: t('orders.routine') }, { key: 'URGENT', label: t('orders.urgent') }]} />
      <PlacePicker kind="lab" label={t('orders.lab')} value={labId} onChange={setLabId} />
      <Field label={t('orders.clinicalNotes')} hint={t('orders.clinicalNotesHint')} value={notes} onChangeText={setNotes} multiline />
      {s.error ? <Text color={colors.emergency}>{s.error}</Text> : null}
      <Actions title={t('orders.sendOrder')} busy={s.busy} disabled={!labId || all.length === 0} onCancel={onCancel}
        submit={() => void s.run(async () => {
          const r = await api<{ lab: string; reference: string }>(`/clinician/patients/${patientId}/lab-orders`, { method: 'POST', body: { labId, tests: all, priority, clinicalNotes: notes.trim() || undefined } });
          return t('orders.sentTo', { place: `${r.lab} (${r.reference})` });
        })} />
    </Card>
  );
}

/** Referral to a hospital or specialist clinic. */
export function ReferralForm({ patientId, onDone, onCancel }: { patientId: string; onDone: (msg: string) => void; onCancel: () => void }) {
  const t = useT();
  const { tc } = useLang();
  const [specialty, setSpecialty] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [urgency, setUrgency] = useState<'ROUTINE' | 'URGENT'>('ROUTINE');
  const [reason, setReason] = useState('');
  const s = useSubmit(patientId, onDone);
  return (
    <Card style={{ gap: 14 }} accent={colors.warnFg}>
      <Text variant="h3">{t('orders.refer')}</Text>
      <Choice label={t('orders.specialty')} value={specialty} onChange={setSpecialty} options={SPECIALTIES.map((x) => ({ key: x, label: tc(x) }))} />
      <PlacePicker kind="hospital" label={t('orders.referTo')} value={to} onChange={setTo} />
      <Choice label={t('orders.urgency')} value={urgency} onChange={setUrgency} options={[{ key: 'ROUTINE', label: t('orders.routine') }, { key: 'URGENT', label: t('orders.urgent') }]} />
      <Field label={t('orders.reason')} hint={t('orders.reasonHint')} value={reason} onChangeText={setReason} multiline />
      {s.error ? <Text color={colors.emergency}>{s.error}</Text> : null}
      <Actions title={t('orders.sendReferral')} busy={s.busy} disabled={!specialty || !to || reason.trim().length < 10} onCancel={onCancel}
        submit={() => void s.run(async () => {
          const r = await api<{ to: string; reference: string }>(`/clinician/patients/${patientId}/referrals`, { method: 'POST', body: { toFacilityId: to, specialty, urgency, reason: reason.trim() } });
          return t('orders.sentTo', { place: `${r.to} (${r.reference})` });
        })} />
    </Card>
  );
}


const BODY_PARTS = ['Chest', 'Abdomen', 'Pelvis', 'Head (brain)', 'Spine', 'Knee', 'Hip', 'Hand and wrist', 'Foot and ankle', 'Shoulder', 'Neck', 'Heart'];

/** Imaging request: X-ray, CT, MRI, ultrasound, with radiation safety questions. */
export function ImagingForm({ patientId, female, onDone, onCancel }: { patientId: string; female: boolean; onDone: (msg: string) => void; onCancel: () => void }) {
  const t = useT();
  const { tc } = useLang();
  const [modality, setModality] = useState<string | null>(null);
  const [part, setPart] = useState<string | null>(null);
  const [otherPart, setOtherPart] = useState('');
  const [question, setQuestion] = useState('');
  const [priority, setPriority] = useState<'ROUTINE' | 'URGENT'>('ROUTINE');
  const [contrast, setContrast] = useState<'no' | 'yes'>('no');
  const [preg, setPreg] = useState<string | null>(female ? null : 'NOT_APPLICABLE');
  const [centre, setCentre] = useState<string | null>(null);
  const s = useSubmit(patientId, onDone);
  const ionising = modality ? ['XRAY', 'CT', 'FLUOROSCOPY', 'MAMMOGRAPHY'].includes(modality) : false;
  const bodyPart = otherPart.trim() || part;
  const ok = modality && bodyPart && centre && question.trim().length >= 10 && (!female || !ionising || preg);
  return (
    <Card style={{ gap: 14 }} accent={colors.link}>
      <Text variant="h3">{t('orders.orderImaging')}</Text>
      <Choice label={t('orders.modality')} value={modality} onChange={setModality} options={['XRAY', 'CT', 'MRI', 'ULTRASOUND', 'MAMMOGRAPHY', 'FLUOROSCOPY'].map((m) => ({ key: m, label: t(`radiology.mod${m}`) }))} />
      <Choice label={t('orders.bodyPart')} value={part} onChange={(p) => { setPart(p); setOtherPart(''); }} options={BODY_PARTS.map((x) => ({ key: x, label: tc(x) }))} />
      <Field label={t('orders.otherBodyPart')} value={otherPart} onChangeText={setOtherPart} />
      <Field label={t('orders.clinicalQuestion')} hint={t('orders.clinicalQuestionHint')} value={question} onChangeText={setQuestion} multiline />
      <Choice label={t('orders.priority')} value={priority} onChange={setPriority} options={[{ key: 'ROUTINE', label: t('orders.routine') }, { key: 'URGENT', label: t('orders.urgent') }]} />
      {modality === 'CT' || modality === 'MRI' ? <Choice label={t('orders.contrast')} value={contrast} onChange={setContrast} options={[{ key: 'no', label: t('common.no') }, { key: 'yes', label: t('common.yes') }]} /> : null}
      {female && ionising ? (
        <Choice label={t('orders.pregnancy')} value={preg} onChange={setPreg} options={['NOT_PREGNANT', 'POSSIBLY_PREGNANT', 'PREGNANT', 'NOT_APPLICABLE'].map((k) => ({ key: k, label: t(`radiology.preg${k}`) }))} />
      ) : null}
      {preg === 'PREGNANT' && ionising ? <Notice tone="danger">{t('orders.pregnantWarning')}</Notice> : null}
      <PlacePicker kind="imaging" label={t('orders.imagingCentre')} value={centre} onChange={setCentre} />
      {s.error ? <Text color={colors.emergency}>{s.error}</Text> : null}
      <Actions title={t('orders.sendImaging')} busy={s.busy} disabled={!ok} onCancel={onCancel}
        submit={() => void s.run(async () => {
          const r = await api<{ centre: string; reference: string }>(`/clinician/patients/${patientId}/imaging-orders`, { method: 'POST', body: { centreId: centre, modality, bodyPart, clinicalQuestion: question.trim(), priority, contrast: contrast === 'yes', pregnancyStatus: preg ?? undefined } });
          return t('orders.sentTo', { place: `${r.centre} (${r.reference})` });
        })} />
    </Card>
  );
}

/** Notifiable disease report to the Directorate of Health. */
export function DiseaseForm({ patientId, onDone, onCancel }: { patientId: string; onDone: (msg: string) => void; onCancel: () => void }) {
  const t = useT();
  const { tc } = useLang();
  const list = useQuery({ queryKey: ['clinician', 'notifiable'], queryFn: () => api<string[]>('/clinician/notifiable-diseases'), staleTime: Infinity });
  const [disease, setDisease] = useState<string | null>(null);
  const [certainty, setCertainty] = useState<'SUSPECTED' | 'CONFIRMED'>('SUSPECTED');
  const [onset, setOnset] = useState('');
  const [notes, setNotes] = useState('');
  const s = useSubmit(patientId, onDone);
  const onsetOk = !onset.trim() || /^\d{4}-\d{2}-\d{2}$/.test(onset.trim());
  return (
    <Card style={{ gap: 14 }} accent={colors.emergency}>
      <Text variant="h3">{t('orders.reportDisease')}</Text>
      <Notice tone="info">{t('orders.reportDiseaseIntro')}</Notice>
      {list.isLoading ? <Loading /> : <Choice label={t('orders.disease')} value={disease} onChange={setDisease} options={(list.data ?? []).map((x) => ({ key: x, label: tc(x) }))} />}
      <Choice label={t('orders.certainty')} value={certainty} onChange={setCertainty} options={[{ key: 'SUSPECTED', label: t('orders.suspected') }, { key: 'CONFIRMED', label: t('orders.confirmed') }]} />
      <Field label={t('orders.onset')} hint={t('orders.onsetHint')} value={onset} onChangeText={setOnset} placeholder="2026-12-08" error={onsetOk ? undefined : t('orders.onsetHint')} />
      <Field label={t('orders.notesOptional')} value={notes} onChangeText={setNotes} multiline />
      {s.error ? <Text color={colors.emergency}>{s.error}</Text> : null}
      <Actions title={t('orders.sendReport')} busy={s.busy} disabled={!disease || !onsetOk} onCancel={onCancel}
        submit={() => void s.run(async () => {
          const r = await api<{ reference: string; governorate: string }>(`/clinician/patients/${patientId}/disease-notifications`, { method: 'POST', body: { disease, certainty, onsetDate: onset.trim() || undefined, notes: notes.trim() || undefined } });
          return t('orders.reportSent', { ref: r.reference, gov: r.governorate });
        })} />
    </Card>
  );
}

interface Orders {
  labs: { id: string; reference: string; tests: string[]; status: string; priority: string; lab: string; by: string; createdAt: string }[];
  referrals: { id: string; reference: string; specialty: string; to: string; status: string; urgency: string; by: string; createdAt: string }[];
  prescriptions: { id: string; status: string; source: string; pharmacy: string | null; createdAt: string; medicines: string[] }[];
  imaging: { id: string; reference: string; modality: string; bodyPart: string; status: string; priority: string; centre: string; createdAt: string; impression: string | null; critical: boolean }[];
}
const LAB_TONE: Record<string, 'OK' | 'INFO' | 'NEUTRAL'> = { RESULTED: 'OK', SAMPLE_TAKEN: 'INFO', ORDERED: 'NEUTRAL' };
const REF_TONE: Record<string, 'OK' | 'WARN' | 'NEUTRAL'> = { ACCEPTED: 'OK', DECLINED: 'WARN', SENT: 'NEUTRAL' };
const RX_TONE: Record<string, 'OK' | 'INFO' | 'NEUTRAL' | 'WARN'> = { COLLECTED: 'OK', READY: 'INFO', APPROVED: 'NEUTRAL', WAITING: 'WARN', DECLINED: 'WARN' };

/** Tests, referrals and prescriptions for this patient, with where each one is now. */
export function OrdersSummary({ patientId }: { patientId: string }) {
  const t = useT();
  const { tc, date, d } = useLang();
  const q = useQuery({ queryKey: ['clinician', 'orders', patientId], queryFn: () => api<Orders>(`/clinician/patients/${patientId}/orders`) });
  if (q.isLoading) return <Loading />;
  const o = q.data;
  if (!o) return null;
  const row = (key: string, title: string, sub: string, tag: string, tone: string) => (
    <View key={key} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="bodyStrong">{title}</Text>
        <Text variant="small" color={colors.muted}>{sub}</Text>
      </View>
      <Tag label={tag} tone={tone as 'OK'} />
    </View>
  );
  const empty = !o.labs.length && !o.referrals.length && !o.prescriptions.length && !o.imaging.length;
  return (
    <Card style={{ gap: 4 }}>
      <Text variant="h3">{t('orders.title')}</Text>
      {empty ? <Text color={colors.muted}>{t('orders.none')}</Text> : null}
      {o.prescriptions.slice(0, 5).map((r) => row(r.id, r.medicines.map((m) => tc(m)).join(', '), `${t('orders.kindRx')} · ${r.pharmacy ? tc(r.pharmacy) : ''} · ${date(r.createdAt)}`, t(`orders.rx${r.status}`), RX_TONE[r.status] ?? 'NEUTRAL'))}
      {o.labs.slice(0, 5).map((l) => row(l.id, l.tests.map((x) => tc(x)).join(', '), `${t('orders.kindLab')} ${d(l.reference)} · ${tc(l.lab)} · ${date(l.createdAt)}`, t(`lab.status${l.status}`), LAB_TONE[l.status] ?? 'NEUTRAL'))}
      {o.imaging.slice(0, 5).map((m) => row(m.id, `${tc(m.modality)}: ${tc(m.bodyPart)}`, `${t('orders.kindImaging')} ${d(m.reference)} · ${tc(m.centre)} · ${date(m.createdAt)}${m.impression ? ` · ${tc(m.impression)}` : ''}`, m.critical ? t('radiology.critical') : t(`radiology.status${m.status}`), m.critical ? 'BAD' : m.status === 'REPORTED' ? 'OK' : 'INFO'))}
      {o.referrals.slice(0, 5).map((r) => row(r.id, tc(r.specialty), `${t('orders.kindRef')} ${d(r.reference)} · ${tc(r.to)} · ${date(r.createdAt)}`, t(`orders.ref${r.status}`), REF_TONE[r.status] ?? 'NEUTRAL'))}
    </Card>
  );
}

export function OrderNotice({ text }: { text: string }) {
  const t = useT();
  return <Notice tone="ok" title={t('orders.sent')}>{text}</Notice>;
}
