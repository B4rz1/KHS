import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { SUBSCRIPTION } from '@khs/shared';
import { api, ApiError, type Tokens } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { Button, Card, colors, FadeUp, Field, Icon, Screen, Text } from '@/ui';
import { Choice, Tick } from '@/features/controls';
import { OccupationPicker, PlanPicker } from '@/features/pickers';

type DocType = 'NATIONAL_ID' | 'PASSPORT';
interface ScannedDoc {
  documentType: DocType;
  number: string;
  fullName: string;
  dateOfBirth: string;
  sex: string;
  placeOfBirth: string;
  expiresOn: string;
  nationality: string;
}

/** Create an account by scanning an Iraqi national ID or passport. Details from the document are locked. */
export default function Register() {
  const t = useT();
  const { signIn } = useSession();
  const { lang } = useLang();
  const [step, setStep] = useState(1);
  const [docType, setDocType] = useState<DocType>('NATIONAL_ID');
  const [scan, setScan] = useState<{ document: ScannedDoc; scanToken: string } | null>(null);
  const [form, setForm] = useState({ phone: '', bloodType: '', address: '', allergies: '', chronicConditions: '', emergencyContact: '', occupation: '' });
  const [consent, setConsent] = useState({ terms: false, share: false, document: false, analytics: false });
  const [plan, setPlan] = useState<'MONTHLY' | 'YEARLY'>('YEARLY');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const back = () => (step > 1 ? setStep(step - 1) : router.back());
  const price = plan === 'YEARLY' ? SUBSCRIPTION.yearlyIQD : SUBSCRIPTION.monthlyIQD;
  const canSubmit = consent.terms && consent.share && consent.document && form.phone.replace(/\D/g, '').length >= 10;

  const submit = async () => {
    if (!scan) return;
    setBusy(true);
    setError(null);
    try {
      const body = {
        scanToken: scan.scanToken,
        ...Object.fromEntries(Object.entries(form).filter(([, v]) => v !== '')),
        phone: form.phone,
        preferredLanguage: lang,
        consentTerms: consent.terms,
        consentShare: consent.share,
        consentDocument: consent.document,
        consentAnalytics: consent.analytics,
        plan,
      };
      const r = await api<Tokens & { khsId: string }>('/register', { method: 'POST', body, auth: false });
      await signIn(r);
      router.replace('/splash');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen back={back} title={t('register.title')} subtitle={t('register.step', { n: step })}>
      {step === 1 && (
        <FadeUp style={{ gap: 12 }}>
          <Text variant="h3">{t('register.chooseDoc')}</Text>
          <Text color={colors.muted}>{t('register.chooseDocSub')}</Text>
          <Choice selected={docType === 'NATIONAL_ID'} onPress={() => setDocType('NATIONAL_ID')} title={t('register.nationalId')} icon="card" />
          <Choice selected={docType === 'PASSPORT'} onPress={() => setDocType('PASSPORT')} title={t('register.passport')} icon="doc" />
          <Button title={t('common.continue')} onPress={() => setStep(2)} full />
        </FadeUp>
      )}
      {step === 2 && (
        <Scanner
          docType={docType}
          onDone={(r) => {
            setScan(r);
            setStep(3);
          }}
        />
      )}
      {step === 3 && scan && (
        <FadeUp style={{ gap: 12 }}>
          <Text variant="h3">{t('register.checkTitle')}</Text>
          <Card style={{ gap: 10, backgroundColor: '#F7FAF8' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="lock" size={16} color={colors.muted} />
              <Text variant="small" color={colors.muted} style={{ flex: 1 }}>{t('register.lockedNote')}</Text>
            </View>
            <Row label={t('profile.fullName')} value={scan.document.fullName} />
            <Row label={t('profile.dateOfBirth')} value={scan.document.dateOfBirth.split('-').reverse().map(Number).join('/')} />
            <Row label={t('profile.gender')} value={scan.document.sex} />
            <Row label={docType === 'NATIONAL_ID' ? t('register.nationalId') : t('register.passport')} value={scan.document.number} />
            <Row label={t('register.placeOfBirth')} value={scan.document.placeOfBirth} />
          </Card>
          <Button title={t('common.continue')} onPress={() => setStep(4)} full />
          <Button title={t('register.scanAgain')} kind="ghost" onPress={() => setStep(2)} />
        </FadeUp>
      )}
      {step === 4 && (
        <FadeUp style={{ gap: 14 }}>
          <Text variant="h3">{t('register.aboutYou')}</Text>
          <Field label={t('profile.phone')} value={form.phone} onChangeText={(v) => setForm({ ...form, phone: v })} keyboardType="phone-pad" placeholder="+964 750 000 0000" />
          <Field label={t('profile.bloodGroup')} value={form.bloodType} onChangeText={(v) => setForm({ ...form, bloodType: v.toUpperCase() })} placeholder="O+" maxLength={3} />
          <Field label={t('profile.address')} value={form.address} onChangeText={(v) => setForm({ ...form, address: v })} />
          <Field label={t('profile.allergies')} value={form.allergies} onChangeText={(v) => setForm({ ...form, allergies: v })} />
          <Field label={t('profile.chronic')} value={form.chronicConditions} onChangeText={(v) => setForm({ ...form, chronicConditions: v })} />
          <Field label={t('profile.emergencyContact')} value={form.emergencyContact} onChangeText={(v) => setForm({ ...form, emergencyContact: v })} />
          <OccupationPicker value={form.occupation} onChange={(v) => setForm({ ...form, occupation: v })} />

          <Text variant="h3" style={{ marginTop: 8 }}>{t('register.consentTitle')}</Text>
          <Tick checked={consent.terms} onChange={(v) => setConsent({ ...consent, terms: v })} label={t('register.consentTerms')} />
          <Tick checked={consent.share} onChange={(v) => setConsent({ ...consent, share: v })} label={t('register.consentShare')} />
          <Tick checked={consent.document} onChange={(v) => setConsent({ ...consent, document: v })} label={t('register.consentDocument')} />
          <Tick checked={consent.analytics} onChange={(v) => setConsent({ ...consent, analytics: v })} label={t('register.consentAnalytics')} />

          <Text variant="h3" style={{ marginTop: 8 }}>{t('register.planTitle')}</Text>
          <PlanPicker plan={plan} onChange={setPlan} />
          {error ? <Text color={colors.emergency}>{error}</Text> : null}
          <Button title={t('register.pay', { amount: price.toLocaleString('en-US') })} onPress={() => void submit()} disabled={!canSubmit} loading={busy} full />
          <Text variant="small" color={colors.muted} align="center">{t('common.demo')}</Text>
        </FadeUp>
      )}
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const { tc } = useLang();
  return (
    <View style={{ gap: 2 }}>
      <Text variant="caption" color={colors.muted}>{tc(label)}</Text>
      <Text variant="bodyStrong">{tc(value)}</Text>
    </View>
  );
}

function Scanner({ docType, onDone }: { docType: DocType; onDone: (r: { document: ScannedDoc; scanToken: string }) => void }) {
  const t = useT();
  const line = useRef(new Animated.Value(0)).current;
  const [phase, setPhase] = useState<'looking' | 'reading'>('looking');
  const [error, setError] = useState(false);
  const started = useRef(false);

  const capture = async () => {
    if (started.current) return;
    started.current = true;
    setPhase('reading');
    try {
      const r = await api<{ document: ScannedDoc; scanToken: string }>('/register/scan', { method: 'POST', body: { documentType: docType }, auth: false });
      setTimeout(() => onDone(r), 1200);
    } catch {
      started.current = false;
      setError(true);
    }
  };

  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(line, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(line, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    loop.start();
    // Demo: auto-capture. Later the on-device ID SDK detects the card and reads MRZ / NFC.
    const id = setTimeout(() => void capture(), 3000);
    return () => {
      loop.stop();
      clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const frameH = docType === 'PASSPORT' ? 260 : 200;
  return (
    <FadeUp style={{ gap: 14 }}>
      <Text variant="h3">{t('register.scanTitle')}</Text>
      <View style={{ height: 360, borderRadius: 24, backgroundColor: '#0F1A15', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <View style={{ width: '82%', height: frameH, borderRadius: 16, borderWidth: 3, borderColor: '#4ADE80', overflow: 'hidden' }}>
          <Animated.View style={{ position: 'absolute', left: 0, right: 0, height: 3, backgroundColor: '#4ADE80', transform: [{ translateY: line.interpolate({ inputRange: [0, 1], outputRange: [0, frameH - 6] }) }] }} />
        </View>
        <Text color={colors.white} align="center" style={{ position: 'absolute', bottom: 22 }}>{phase === 'looking' ? t('register.looking') : t('register.reading')}</Text>
      </View>
      {error ? <Text color={colors.emergency}>{t('common.error')}</Text> : null}
      <Button title={t('register.takePhoto')} onPress={() => void capture()} full icon={<Icon name="scan" color={colors.white} size={18} />} />
    </FadeUp>
  );
}
