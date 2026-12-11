import { router } from 'expo-router';
import { View } from 'react-native';
import { useLang, useT } from '@/lib/i18n';
import { useEmergencyCard } from '@/lib/queries';
import { Button, Card, colors, ErrorView, FadeUp, Flag, Loading, QRCode, Screen, Text } from '@/ui';

/** The emergency card. Free and always available, even without a subscription. */
export default function EmergencyCard() {
  const t = useT();
  const { tc, d, date } = useLang();
  const q = useEmergencyCard();
  const c = q.data;
  const field = (label: string, value: string, strong?: boolean) => (
    <View style={{ gap: 2 }}>
      <Text variant="overline" color={colors.muted}>{label}</Text>
      <Text variant={strong ? 'h3' : 'bodyStrong'} color={strong ? colors.emergency : colors.text}>{value}</Text>
    </View>
  );
  return (
    <Screen back>
      {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
      {c ? (
        <FadeUp style={{ gap: 16 }}>
          <Card level={3} style={{ padding: 0, overflow: 'hidden' }}>
            <View style={{ backgroundColor: colors.emergency, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Flag width={40} />
              <Text variant="title" color={colors.white} style={{ flex: 1 }}>{t('emergency.title')}</Text>
            </View>
            <View style={{ padding: 18, gap: 14 }}>
              <Text variant="h2">{tc(c.fullName)}</Text>
              <Text color={colors.muted}>{date(c.dateOfBirth)} · {t('home.khsNumber')} {c.khsId}</Text>
              <View style={{ flexDirection: 'row', gap: 16 }}>
                <View style={{ flex: 1 }}>{field(t('emergency.blood'), c.bloodType ?? '—', true)}</View>
                <View style={{ flex: 2 }}>{field(t('emergency.allergies'), c.allergies.map((a) => tc(a.title) + (a.severity ? ` (${tc(a.severity)})` : '')).join(', ') || '—', true)}</View>
              </View>
              {field(t('emergency.conditions'), c.conditions.map((x) => tc(x)).join(', ') || '—')}
              {field(t('emergency.medicines'), c.medicines.map((x) => tc(x)).join(', ') || '—')}
              {field(t('emergency.contact'), c.emergencyContact ? d(tc(c.emergencyContact)) : '—')}
              <View style={{ alignItems: 'center', paddingTop: 6, gap: 10 }}>
                <QRCode value={c.qrPayload} size={180} />
                <Text variant="small" color={colors.muted} align="center">{t('emergency.qrNote')}</Text>
              </View>
            </View>
          </Card>
          <Button title={t('emergency.edit')} kind="secondary" full onPress={() => router.push('/patient/profile')} />
        </FadeUp>
      ) : null}
    </Screen>
  );
}
