import { Link, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { api, ApiError, type Tokens } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { STAFF_IDLE_MINUTES, useSession } from '@/lib/session';
import { Button, colors, Field, Icon, Notice, PressableScale, Text, type IconName } from '@/ui';
import { AuthFrame } from '@/features/AuthFrame';

/** Demo accounts, one per workspace, so a demonstration can switch roles in one tap. */
const DEMO: { licence: string; role: string; icon: IconName }[] = [
  { licence: 'KRG-MD-20417', role: 'DOCTOR', icon: 'stethoscope' },
  { licence: 'KRG-MD-30115', role: 'DOCTOR', icon: 'bed' },
  { licence: 'KRG-RN-30220', role: 'NURSE', icon: 'heart' },
  { licence: 'KRG-PH-40112', role: 'PHARMACIST', icon: 'pill' },
  { licence: 'KRG-LB-50218', role: 'LAB', icon: 'flask' },
  { licence: 'KRG-RD-60231', role: 'RADIOLOGY', icon: 'xray' },
  { licence: 'KRG-MOH-00001', role: 'MINISTRY', icon: 'chart' },
];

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
      <View style={{ gap: 8, padding: 12, borderRadius: 14, backgroundColor: colors.goldBg, borderWidth: 1, borderColor: 'rgba(253,185,19,0.35)' }}>
        <Text variant="small" color={colors.goldFg}>{t('auth.demoClinician')}</Text>
        <Text variant="caption" weight={700} color={colors.goldFg}>{t('auth.demoPick')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {DEMO.map((a) => {
            const on = licence === a.licence;
            return (
              <PressableScale key={a.licence} onPress={() => { setLicence(a.licence); setPassword('khs-demo'); setCode('123456'); setError(null); }} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${t(`ministry.role${a.role}`)} ${a.licence}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 34, paddingHorizontal: 10, borderRadius: 17, backgroundColor: on ? colors.primary : colors.white, borderWidth: 1, borderColor: on ? colors.primary : colors.border }}>
                <Icon name={a.icon} color={on ? colors.white : colors.primary} size={14} />
                <Text variant="caption" weight={700} color={on ? colors.white : colors.text}>{t(`ministry.role${a.role}`)}{a.licence === 'KRG-MD-30115' ? ` · ${t('auth.demoHospital')}` : ''}</Text>
              </PressableScale>
            );
          })}
        </View>
      </View>
      <Button title={t('auth.signIn')} onPress={() => void submit()} disabled={!licence || password.length < 6 || code.length !== 6} loading={busy} full />
      {error ? <Text color={colors.emergency}>{error}</Text> : null}
      <View style={{ alignItems: 'center', marginTop: 8 }}>
        <Link href="/sign-in" style={{ color: colors.link, textDecorationLine: 'underline', minHeight: 44, fontSize: 16 }}>{t('auth.patientInstead')}</Link>
      </View>
    </AuthFrame>
  );
}
