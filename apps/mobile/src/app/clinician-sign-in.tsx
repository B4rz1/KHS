import { Link, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { api, ApiError, type Tokens } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { STAFF_IDLE_MINUTES, useSession } from '@/lib/session';
import { Button, colors, Field, Notice, Text } from '@/ui';
import { AuthFrame } from '@/features/AuthFrame';

/** Clinician sign-in: licence number + password + authenticator code. Accounts are made by the facility admin. */
export default function ClinicianSignIn() {
  const t = useT();
  const { signIn, idleSignedOut } = useSession();
  const { d } = useLang();
  const [licence, setLicence] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const tokens = await api<Tokens>('/auth/clinician/login', { method: 'POST', body: { licenceNumber: licence, password, code }, auth: false });
      await signIn(tokens);
      router.replace('/staff');
    } catch (e) {
      setError(e instanceof ApiError && e.status < 500 ? t('auth.invalid') : t('common.error'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthFrame title={t('auth.clinicianTitle')} subtitle={t('auth.clinicianSub')} clinician>
      {idleSignedOut ? <Notice tone="info" title={t('access.idleTitle')}>{t('access.idleText', { n: d(String(STAFF_IDLE_MINUTES)) })}</Notice> : null}
      <Field label={t('auth.licence')} value={licence} onChangeText={setLicence} autoCapitalize="characters" autoComplete="username" placeholder="KRG-MD-00000" />
      <Field label={t('auth.password')} value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" />
      <Field label={t('auth.securityCode')} value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" autoComplete="one-time-code" maxLength={6} />
      <Text variant="small" color={colors.goldFg}>{t('auth.demoClinician')}</Text>
      <Button title={t('auth.signIn')} onPress={() => void submit()} disabled={!licence || password.length < 6 || code.length !== 6} loading={busy} full />
      {error ? <Text color={colors.emergency}>{error}</Text> : null}
      <View style={{ alignItems: 'center', marginTop: 8 }}>
        <Link href="/sign-in" style={{ color: colors.link, textDecorationLine: 'underline', minHeight: 44, fontSize: 16 }}>{t('auth.patientInstead')}</Link>
      </View>
    </AuthFrame>
  );
}
