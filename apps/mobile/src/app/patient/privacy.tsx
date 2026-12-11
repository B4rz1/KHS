import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { api } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { KEYS, prefs } from '@/lib/storage';
import { Button, Card, colors, Icon, Screen, SectionTitle, Text } from '@/ui';
import { ToggleRow } from '@/features/controls';
import { saveCookieChoices, type CookieChoices } from '@/features/PrivacySheet';

const POLICY = ['collect', 'use', 'share', 'keep', 'rights', 'cookies'] as const;

/** Privacy and policies. Accounts are permanent government records: there is no "close my account". */
export default function Privacy() {
  const t = useT();
  const [c, setC] = useState<CookieChoices>({ preferences: false, statistics: false });
  const [saved, setSaved] = useState(false);
  const [exported, setExported] = useState(false);
  useEffect(() => {
    void prefs.get(KEYS.cookies).then((v) => { if (v) setC(JSON.parse(v) as CookieChoices); });
  }, []);
  const update = (next: CookieChoices) => {
    setC(next);
    setSaved(false);
  };
  return (
    <Screen back title={t('privacy.title')}>
      {POLICY.map((k) => (
        <Card key={k} style={{ gap: 6 }}>
          <Text variant="title">{t(`privacy.policy.${k}Title`)}</Text>
          <Text color={colors.textSoft}>{t(`privacy.policy.${k}Body`)}</Text>
        </Card>
      ))}
      <SectionTitle>{t('privacy.changeCookies')}</SectionTitle>
      <Card style={{ gap: 4 }}>
        <ToggleRow title={t('privacy.essential')} subtitle={t('privacy.essentialSub')} value locked lockedLabel={t('common.alwaysOn')} />
        <ToggleRow title={t('privacy.preferences')} subtitle={t('privacy.preferencesSub')} value={c.preferences} onChange={(v) => update({ ...c, preferences: v })} />
        <ToggleRow title={t('privacy.stats')} subtitle={t('privacy.statsSub')} value={c.statistics} onChange={(v) => update({ ...c, statistics: v })} />
        <Button title={saved ? t('privacy.choicesSaved') : t('privacy.saveChoices')} kind="secondary" onPress={() => void saveCookieChoices(c).then(() => setSaved(true))} />
      </Card>
      <Button title={t('privacy.download')} kind="secondary" full icon={<Icon name="doc" color={colors.primary} size={18} />} onPress={() => void api('/me/export').then(() => setExported(true)).catch(() => setExported(true))} />
      {exported ? <Text variant="small" color={colors.primary}>{t('privacy.downloadNote')}</Text> : null}
      <View style={{ flexDirection: 'row', gap: 10, padding: 12, borderRadius: 14, backgroundColor: colors.infoBg }}>
        <Icon name="lock" color={colors.infoFg} size={20} />
        <Text variant="small" color={colors.infoFg} style={{ flex: 1 }}>{t('privacy.permanent')}</Text>
      </View>
      <Text variant="small" color={colors.muted}>{t('privacy.questions')}</Text>
    </Screen>
  );
}
