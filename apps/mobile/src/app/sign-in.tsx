import { Link, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { api, ApiError, type Tokens } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { Button, colors, Field, Text } from '@/ui';
import { AuthFrame } from '@/features/AuthFrame';

/** Patient sign-in: national ID or phone number + SMS code. Separate from clinician sign-in. */
export default function PatientSignIn() {
  const t = useT();
  const { signIn } = useSession();
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'id' | 'code'>('id');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoCode, setDemoCode] = useState<string | null>(null);

  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ sent: boolean; demoCode?: string }>('/auth/patient/otp', { method: 'POST', body: { identifier }, auth: false });
      setDemoCode(r.demoCode ?? null);
      setStep('code');
    } catch {
      setError(t('common.error'));
    } finally {
      setBusy(false);
    }
  };
  const verify = async () => {
    setBusy(true);
    setError(null);
    try {
      const tokens = await api<Tokens>('/auth/patient/verify', { method: 'POST', body: { identifier, code }, auth: false });
      await signIn(tokens);
      router.replace('/splash');
    } catch (e) {
      setError(e instanceof ApiError && e.status < 500 ? t('auth.invalid') : t('common.error'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthFrame title={t('auth.patientTitle')} subtitle={t('auth.patientSub')}>
      <Field label={t('auth.idOrPhone')} placeholder={t('auth.idOrPhonePlaceholder')} value={identifier} onChangeText={setIdentifier} keyboardType="phone-pad" autoComplete="tel" locked={step === 'code'} />
      {step === 'code' ? (
        <>
          <Field label={t('auth.code')} value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" hint={t('auth.codeSent')} maxLength={6} />
          {demoCode ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <Text variant="small" color={colors.goldFg} style={{ flex: 1, minWidth: 180 }}>{t('auth.demoPatient')}</Text>
              <Button title={t('auth.demoFill')} kind="secondary" small onPress={() => setCode(demoCode)} />
            </View>
          ) : null}
          <Button title={t('auth.verify')} onPress={() => void verify()} disabled={code.length !== 6} loading={busy} full />
        </>
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Text variant="small" color={colors.goldFg} style={{ flex: 1, minWidth: 180 }}>{t('auth.demoPatient')}</Text>
            <Button title={t('auth.demoFill')} kind="secondary" small onPress={() => setIdentifier('1979 4832 0177 65')} />
          </View>
          <Button title={t('auth.sendCode')} onPress={() => void send()} disabled={identifier.replace(/\D/g, '').length < 6} loading={busy} full />
        </>
      )}
      {error ? <Text color={colors.emergency}>{error}</Text> : null}
      <View style={{ alignItems: 'center', gap: 14, marginTop: 8 }}>
        <Text color={colors.muted}>
          {t('auth.noAccount')}{' '}
          <Link href="/register" style={{ color: colors.link, textDecorationLine: 'underline' }}>{t('auth.createAccount')}</Link>
        </Text>
        <Link href="/clinician-sign-in" style={{ color: colors.link, textDecorationLine: 'underline', minHeight: 44, fontSize: 16 }}>{t('auth.clinicianInstead')}</Link>
      </View>
    </AuthFrame>
  );
}
