import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { EMERGENCY_NUMBER } from '@khs/shared';
import { useLang, useT } from '@/lib/i18n';
import { Button, Card, colors, FadeUp, Icon, Screen, Text } from '@/ui';

const ETA_MIN = 7;

/**
 * Emergency SOS. Counts down 5 seconds so a mistaken press can be cancelled, then shows the
 * "help is on the way" screen. This is a demo: no ambulance is dispatched yet.
 */
export default function Sos() {
  const t = useT();
  const { d } = useLang();
  const [left, setLeft] = useState(5);
  const [sent, setSent] = useState(false);
  const [eta, setEta] = useState(ETA_MIN);
  const [confirmSafe, setConfirmSafe] = useState(false);

  useEffect(() => {
    if (sent) return;
    if (left <= 0) { setSent(true); return; }
    const id = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(id);
  }, [left, sent]);
  useEffect(() => {
    if (!sent) return;
    const id = setInterval(() => setEta((m) => Math.max(0, m - 1)), 60_000);
    return () => clearInterval(id);
  }, [sent]);

  const call = (n: string) => void Linking.openURL(`tel:${n}`).catch(() => undefined);
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/patient'));

  if (!sent) {
    return (
      <Screen stripe={false} contentStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: 22 }}>
        <Text variant="overline" color={colors.emergency}>{t('sos.label')}</Text>
        <Text variant="h2" align="center">{t('sos.sendingIn')}</Text>
        <View style={{ width: 180, height: 180, borderRadius: 90, backgroundColor: colors.emergency, alignItems: 'center', justifyContent: 'center' }} accessibilityLiveRegion="assertive">
          <Text variant="display" color={colors.white} style={{ fontSize: 80, lineHeight: 90 }}>{d(String(left))}</Text>
          <Text color={colors.white}>{t('sos.seconds')}</Text>
        </View>
        <Card style={{ flexDirection: 'row', gap: 10, alignItems: 'center', alignSelf: 'stretch' }}>
          <Icon name="pin" color={colors.emergency} />
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">{t('sos.yourLocation')}</Text>
            <Text variant="small" color={colors.muted}>{t('sos.accuracy')}</Text>
          </View>
        </Card>
        <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch' }}>
          <Button title={t('common.cancel')} kind="secondary" style={{ flex: 1 }} onPress={leave} />
          <Button title={t('sos.sendNow')} kind="danger" style={{ flex: 1 }} onPress={() => setSent(true)} />
        </View>
        <Text variant="small" color={colors.muted} align="center">{t('sos.locationNote')}</Text>
      </Screen>
    );
  }

  const steps = [t('sos.stepLocation'), t('sos.stepHospital'), t('sos.stepAmbulance'), t('sos.stepCard'), t('sos.stepContact')];
  return (
    <Screen stripe={false}>
      <FadeUp style={{ alignItems: 'center', gap: 10, marginTop: 10 }}>
        <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: colors.emergency, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="medkit" color={colors.white} size={38} />
        </View>
        <Text variant="h1" align="center">{t('sos.onTheWay')}</Text>
        <Text color={colors.muted} align="center">{t('sos.stay')}</Text>
      </FadeUp>
      <Card style={{ alignItems: 'center', gap: 4 }}>
        <Text color={colors.muted}>{t('sos.arrivesIn')}</Text>
        <Text variant="display" color={colors.emergency}>{eta > 0 ? `${d(String(eta))} ${t('sos.min')}` : t('sos.arriving')}</Text>
      </Card>
      <Card style={{ gap: 12 }}>
        {steps.map((s) => (
          <View key={s} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="check" color={colors.primary} size={14} strokeWidth={3} />
            </View>
            <Text style={{ flex: 1 }}>{s}</Text>
          </View>
        ))}
      </Card>
      <Button title={d(t('sos.call122'))} kind="danger" full icon={<Icon name="phone" color={colors.white} size={18} />} onPress={() => call(EMERGENCY_NUMBER)} />
      <Button title={t('sos.callHospital')} kind="secondary" full icon={<Icon name="phone" color={colors.primary} size={18} />} onPress={() => call(EMERGENCY_NUMBER)} />
      {confirmSafe ? (
        <Card style={{ gap: 10, backgroundColor: colors.badBg }}>
          <Text color={colors.badFg}>{t('sos.confirmCancel')}</Text>
          <Button title={t('sos.imSafe')} kind="danger" small onPress={leave} />
          <Button title={t('sos.needHelp')} kind="secondary" small onPress={() => setConfirmSafe(false)} />
        </Card>
      ) : (
        <Button title={t('sos.imSafe')} kind="ghost" onPress={() => setConfirmSafe(true)} />
      )}
      <Text variant="small" color={colors.muted} align="center">{t('sos.free')}</Text>
      <Text variant="small" color={colors.warnFg} align="center">{t('sos.mock')}</Text>
    </Screen>
  );
}
