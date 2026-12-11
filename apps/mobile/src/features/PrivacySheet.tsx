import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { KEYS, prefs } from '@/lib/storage';
import { Button, colors, Icon, Text } from '@/ui';
import { ToggleRow } from './controls';

export interface CookieChoices {
  preferences: boolean;
  statistics: boolean;
}

export async function saveCookieChoices(c: CookieChoices) {
  await prefs.set(KEYS.cookies, JSON.stringify(c));
  await api('/me/cookies', { method: 'POST', body: c }).catch(() => undefined);
}

/** "Your privacy at KHS": shown once per device on first open of the patient app. */
export function PrivacySheet() {
  const t = useT();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [c, setC] = useState<CookieChoices>({ preferences: false, statistics: false });
  useEffect(() => {
    void prefs.get(KEYS.cookies).then((v) => setOpen(!v));
  }, []);
  const save = async (choices: CookieChoices) => {
    await saveCookieChoices(choices);
    setOpen(false);
  };
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={() => undefined}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(10,30,20,.35)' }}>
        <View style={{ backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, paddingBottom: 22 + insets.bottom, gap: 10, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="shield" color={colors.primary} />
            </View>
            <Text variant="h2" style={{ flex: 1 }}>{t('privacy.sheetTitle')}</Text>
          </View>
          <Text color={colors.textSoft}>{t('privacy.sheetBody')}</Text>
          <ToggleRow title={t('privacy.essential')} subtitle={t('privacy.essentialSub')} value locked lockedLabel={t('common.alwaysOn')} />
          <ToggleRow title={t('privacy.preferences')} subtitle={t('privacy.preferencesSub')} value={c.preferences} onChange={(v) => setC({ ...c, preferences: v })} />
          <ToggleRow title={t('privacy.stats')} subtitle={t('privacy.statsSub')} value={c.statistics} onChange={(v) => setC({ ...c, statistics: v })} />
          <Button title={t('privacy.acceptAll')} onPress={() => void save({ preferences: true, statistics: true })} full />
          <Button title={t('privacy.saveChoices')} kind="secondary" onPress={() => void save(c)} full />
          <Pressable onPress={() => { void save(c).then(() => router.push('/patient/privacy')); }} style={{ minHeight: 44, justifyContent: 'center' }} accessibilityRole="link">
            <Text variant="bodyStrong" color={colors.primary} align="center">{t('privacy.readPolicy')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
