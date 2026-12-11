import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { EMERGENCY_NUMBER } from '@khs/shared';
import { useLang, useT } from '@/lib/i18n';
import { useAppointments, useProfile } from '@/lib/queries';
import { useSession } from '@/lib/session';
import { Button, Card, colors, ErrorView, Icon, LinkList, Notice, Screen, SectionTitle, SummaryList, Text, useLayout } from '@/ui';
import { AccountMenu } from '@/features/AccountMenu';
import { PrivacySheet } from '@/features/PrivacySheet';
import { BrandBar } from '@/features/Shell';
import { personName } from '@/features/names';
import { AppointmentWhen } from '@/features/appointment';

function greetingKey(): string {
  const h = (new Date().getUTCHours() + 3) % 24;
  return h < 12 ? 'home.morning' : h < 17 ? 'home.afternoon' : 'home.evening';
}

/** Patient home: who you are, emergency help, next appointment, and links to every service. */
export default function Home() {
  const t = useT();
  const { lang, tc, d } = useLang();
  const { wide, desktop } = useLayout();
  const { actingFor, setActingFor } = useSession();
  const profile = useProfile();
  const appts = useAppointments();
  const [menu, setMenu] = useState(false);
  const p = profile.data;
  const name = personName(p, lang, tc);
  const next = appts.data?.next;

  if (profile.isError) return <Screen><ErrorView onRetry={() => void profile.refetch()} /></Screen>;

  const accountButton = (
    <Pressable onPress={() => setMenu(true)} accessibilityRole="button" accessibilityLabel={t('menu.open')} accessibilityState={{ expanded: menu }}
      style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, borderRadius: 4, borderWidth: 1, borderColor: wide ? colors.border : 'rgba(255,255,255,.5)', backgroundColor: wide ? colors.white : 'transparent' }}>
      <Icon name="user" color={wide ? colors.primary : colors.white} size={18} />
      <Text variant="smallStrong" color={wide ? colors.text : colors.white}>{p?.initials ?? ''}</Text>
      <Icon name="forward" color={wide ? colors.muted : colors.white} size={14} />
    </Pressable>
  );

  const emergency = (
    <View style={{ backgroundColor: colors.white, borderRadius: 8, borderWidth: 1, borderColor: colors.border, borderTopWidth: 6, borderTopColor: colors.emergency, padding: 20, gap: 12 }}>
      <Text variant="h2">{t('home.emergencyTitle')}</Text>
      <Text color={colors.textSoft}>{d(t('home.emergencyText'))}</Text>
      <Button title={t('home.sosTitle')} kind="danger" full icon={<Icon name="alert" color={colors.white} size={18} />} onPress={() => router.push('/patient/sos')} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Button title={d(t('sos.call122'))} kind="secondary" small icon={<Icon name="phone" color={colors.primary} size={16} />} onPress={() => void Linking.openURL(`tel:${EMERGENCY_NUMBER}`).catch(() => undefined)} />
        <Button title={t('home.emergencyCard')} kind="secondary" small icon={<Icon name="qr" color={colors.primary} size={16} />} onPress={() => router.push('/patient/emergency-card')} />
      </View>
    </View>
  );

  const nextCard = next ? (
    <Card accent={colors.primary} style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <Text variant="smallStrong" color={colors.muted}>{t('home.nextAppointmentTitle')}</Text>
        <Text variant="caption" weight={600} color={next.facility.sector === 'PUBLIC' ? colors.okFg : colors.neutralFg} style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, backgroundColor: next.facility.sector === 'PUBLIC' ? colors.okBg : colors.neutralBg }}>
          {t(next.facility.sector === 'PUBLIC' ? 'common.public' : 'common.private')}
        </Text>
      </View>
      <AppointmentWhen a={next} big />
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 6, flexWrap: 'wrap' }}>
        <Button title={t('home.manage')} small onPress={() => router.navigate('/patient/appointments')} />
        <Button title={t('home.directions')} small kind="secondary" />
      </View>
    </Card>
  ) : appts.isSuccess ? (
    <Card accent={colors.primary} style={{ gap: 12 }}>
      <Text variant="bodyStrong">{t('home.noAppointments')}</Text>
      <Button title={t('appointments.book')} small onPress={() => router.push('/patient/book')} />
    </Card>
  ) : null;

  const health = (
    <LinkList rows={[
      { key: 'rx', icon: 'pill', title: t('home.tilePrescriptions'), subtitle: t('home.hintPrescriptions'), onPress: () => router.navigate('/patient/prescriptions') },
      { key: 'ap', icon: 'calendar', title: t('home.tileAppointments'), subtitle: t('home.hintAppointments'), onPress: () => router.navigate('/patient/appointments') },
      { key: 'lab', icon: 'flask', title: t('home.tileResults'), subtitle: t('home.hintResults'), onPress: () => router.push('/patient/record/labs') },
      { key: 'vax', icon: 'syringe', title: t('home.tileVaccinations'), subtitle: t('home.hintVaccinations'), onPress: () => router.push('/patient/record/vax') },
      { key: 'pmh', icon: 'heart', title: t('home.tileConditions'), subtitle: t('home.hintConditions'), onPress: () => router.push('/patient/record/pmh') },
      { key: 'docs', icon: 'doc', title: t('home.tileDocuments'), subtitle: t('home.hintDocuments'), onPress: () => router.push('/patient/record/docs') },
    ]} />
  );

  const services = (
    <LinkList rows={[
      { key: 'book', icon: 'plus', title: t('home.quickBook'), onPress: () => router.push('/patient/book') },
      { key: 'renew', icon: 'pill', title: t('home.quickRenew'), onPress: () => router.navigate('/patient/prescriptions') },
      { key: 'msg', icon: 'message', title: t('home.quickMessage'), onPress: () => router.navigate('/patient/messages') },
      { key: 'rec', icon: 'record', title: t('home.quickRecord'), onPress: () => router.navigate('/patient/record') },
    ]} />
  );

  const identity = p ? (
    <Card style={{ gap: 4, paddingVertical: 8 }}>
      <SummaryList rows={[
        { label: t('home.khsNumber'), value: d(p.khsId) },
        ...(p.bloodType ? [{ label: t('profile.bloodGroup'), value: p.bloodType, strong: true }] : []),
        ...(p.allergies.length ? [{ label: t('profile.allergies'), value: p.allergies.map((a) => tc(a)).join(', '), strong: true, color: colors.emergency }] : []),
      ]} />
    </Card>
  ) : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgMid }}>
      {!wide ? <BrandBar right={accountButton} /> : null}
      <Screen maxWidth={1120} refreshing={profile.isRefetching} onRefresh={() => { void profile.refetch(); void appts.refetch(); }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text color={colors.muted}>{t(greetingKey())}</Text>
            <Text variant={wide ? 'display' : 'h1'} accessibilityRole="header">{name}</Text>
          </View>
          {wide ? accountButton : null}
        </View>

        {actingFor && p ? (
          <Notice tone="warn">
            <View style={{ gap: 10 }}>
              <Text variant="bodyStrong">{t('home.managing', { name })}</Text>
              <Button title={t('home.switchBack')} kind="secondary" small onPress={() => setActingFor(null)} />
            </View>
          </Notice>
        ) : null}

        {desktop ? (
          <View style={{ flexDirection: 'row', gap: 24, alignItems: 'flex-start' }}>
            <View style={{ flex: 3, gap: 16 }}>
              {nextCard}
              <SectionTitle>{t('home.yourHealth')}</SectionTitle>
              {health}
            </View>
            <View style={{ flex: 2, gap: 16 }}>
              {emergency}
              {identity}
              <SectionTitle>{t('home.services')}</SectionTitle>
              {services}
            </View>
          </View>
        ) : (
          <>
            {emergency}
            {nextCard}
            {identity}
            <SectionTitle>{t('home.yourHealth')}</SectionTitle>
            {health}
            <SectionTitle>{t('home.services')}</SectionTitle>
            {services}
          </>
        )}
        <Text variant="caption" color={colors.muted} align="center" style={{ marginTop: 8 }}>{d(t('common.demo'))}</Text>
      </Screen>
      <AccountMenu open={menu} onClose={() => setMenu(false)} />
      <PrivacySheet />
    </View>
  );
}
