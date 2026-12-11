import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { BLOOD_GROUPS } from '@khs/shared';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { useInvalidate, useProfile } from '@/lib/queries';
import { useSession } from '@/lib/session';
import { Button, colors, ErrorView, Field, Loading, Screen, SectionTitle, Text } from '@/ui';
import { OccupationPicker } from '@/features/pickers';
import { personName } from '@/features/names';
import { ToggleRow } from '@/features/controls';
import { KEYS, prefs } from '@/lib/storage';

/** Profile: identity fields are locked (they come from the scanned ID); the rest can be edited. */
export default function Profile() {
  const t = useT();
  const { tc, lang, date, d } = useLang();
  const { actingFor } = useSession();
  const q = useProfile();
  const invalidate = useInvalidate();
  const p = q.data;
  const [form, setForm] = useState({ phone: '', address: '', emergencyContact: '', bloodType: '', occupation: '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => {
    if (p) setForm({ phone: p.phone ?? '', address: p.address ?? '', emergencyContact: p.emergencyContact ?? '', bloodType: p.bloodType ?? '', occupation: p.occupation ?? '' });
  }, [p]);

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await api('/me', {
        method: 'PATCH',
        body: { phone: form.phone || undefined, address: form.address || undefined, emergencyContact: form.emergencyContact || undefined, bloodType: form.bloodType || undefined, occupation: form.occupation || undefined },
      });
      await invalidate('me', 'emergency', 'family');
      setMsg({ ok: true, text: t('common.saved') });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof ApiError ? e.message : t('common.error') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen back title={t('profile.title')}>
      {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
      {p ? (
        <>
          <Text variant="small" color={colors.muted}>{t('profile.lockedNote')}</Text>
          <Field label={t('profile.fullName')} value={personName(p, lang, tc)} locked editable={false} />
          <Field label={t('profile.dateOfBirth')} value={date(p.dateOfBirth)} locked editable={false} />
          <Field label={t('profile.gender')} value={tc(p.sex === 'FEMALE' ? 'Female' : 'Male')} locked editable={false} />
          <Field label={t('profile.khsId')} value={d(`${p.nationalId ?? ''} · ${p.khsId}`)} locked editable={false} />
          <SectionTitle>{t('profile.editable')}</SectionTitle>
          {!actingFor ? <Field label={t('profile.phone')} value={form.phone} onChangeText={(v) => setForm({ ...form, phone: v })} keyboardType="phone-pad" /> : null}
          <Field label={t('profile.address')} value={form.address} onChangeText={(v) => setForm({ ...form, address: v })} />
          <Field label={t('profile.emergencyContact')} value={form.emergencyContact} onChangeText={(v) => setForm({ ...form, emergencyContact: v })} />
          <Text variant="smallStrong" color={colors.textSoft}>{t('profile.bloodGroup')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {BLOOD_GROUPS.map((b) => {
              const on = form.bloodType === b;
              return (
                <Pressable key={b} onPress={() => setForm({ ...form, bloodType: b })} accessibilityRole="radio" accessibilityState={{ checked: on }}
                  style={{ minWidth: 56, minHeight: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: on ? colors.emergency : colors.border, backgroundColor: on ? colors.badBg : colors.white }}>
                  <Text variant="bodyStrong" color={on ? colors.emergency : colors.text}>{b}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={{ gap: 4 }}>
            <Text variant="smallStrong" color={colors.textSoft}>{t('profile.allergies')}</Text>
            <Text>{p.allergies.map((a) => tc(a)).join(', ') || '—'}</Text>
            <Text variant="smallStrong" color={colors.textSoft} style={{ marginTop: 8 }}>{t('profile.chronic')}</Text>
            <Text>{p.conditions.map((c) => tc(c)).join(', ') || '—'}</Text>
            <Text variant="small" color={colors.muted}>{t('profile.clinicalNote')}</Text>
          </View>
          {!actingFor ? (
            <>
              <OccupationPicker value={form.occupation} onChange={(v) => setForm({ ...form, occupation: v })} />
            </>
          ) : null}
          {msg ? <Text color={msg.ok ? colors.primary : colors.emergency}>{msg.text}</Text> : null}
          <Button title={t('common.save')} loading={busy} onPress={() => void save()} full />
          <SectionTitle>{t('intro.settingsTitle')}</SectionTitle>
          <IntroSetting />
        </>
      ) : null}
    </Screen>
  );
}

/** Play the Kurdistan intro after sign-in. Stored on this device. */
function IntroSetting() {
  const t = useT();
  const [on, setOn] = useState(true);
  useEffect(() => { void prefs.get(KEYS.introOff).then((v) => setOn(v !== '1')); }, []);
  return (
    <ToggleRow title={t('intro.settingTitle')} subtitle={t('intro.settingText')} value={on}
      onChange={(v) => { setOn(v); void (v ? prefs.remove(KEYS.introOff) : prefs.set(KEYS.introOff, '1')); }} />
  );
}
