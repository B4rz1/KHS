import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { EMERGENCY_NUMBER } from '@khs/shared';
import { useLang, useT } from '@/lib/i18n';
import { useAppointments, useProfile } from '@/lib/queries';
import { useSession } from '@/lib/session';
import { Button, Card, colors, ErrorView, Icon, LinkList, Notice, Screen, SectionTitle, shadow, Text, useLayout } from '@/ui';
import { AccountMenu } from '@/features/AccountMenu';
import { PrivacySheet } from '@/features/PrivacySheet';
import { BrandBar } from '@/features/Shell';
import { personName } from '@/features/names';
import { AppointmentWhen } from '@/features/appointment';
import { GreetingCard } from '@/features/GreetingCard';
import { useMyCare, useMyHealth } from '@/features/health';
import { ActionCards, HealthGlance, ServiceGrid, useActions } from '@/features/PatientDashboard';

/** Patient home: who you are, what needs attention, health at a glance, emergency help and every service. */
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
  const care = useMyCare();
  const health = useMyHealth();
  const actions = useActions(care.data, health.data);

  if (profile.isError) return <Screen><ErrorView onRetry={() => void profile.refetch()} /></Screen>;

  const accountButton = (
    <Pressable onPress={() => setMenu(true)} accessibilityRole="button" accessibilityLabel={t('menu.open')} accessibilityState={{ expanded: menu }}
      style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: wide ? colors.border : 'rgba(255,255,255,.5)', backgroundColor: wide ? colors.white : 'transparent' }}>
      <Icon name="user" color={wide ? colors.primary : colors.white} size={18} />
      <Text variant="smallStrong" color={wide ? colors.text : colors.white}>{p?.initials ?? ''}</Text>
      <Icon name="forward" color={wide ? colors.muted : colors.white} size={14} />
    </Pressable>
  );

  const emergency = (
    <View style={[{ backgroundColor: colors.white, borderRadius: 14, borderWidth: 1, borderColor: colors.emergencyBorder, borderTopWidth: 5, borderTopColor: colors.emergency, padding: 20, gap: 12 }, shadow(1)]}>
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

  const actionList = <ActionCards actions={actions} max={desktop ? 4 : 3} />;
  const glance = health.data ? <HealthGlance h={health.data} /> : null;
  const services = (
    <ServiceGrid items={[
      { key: 'care', icon: 'activity', title: t('home.tileCare'), subtitle: t('home.hintCare'), href: '/patient/care' },
      { key: 'rx', icon: 'pill', title: t('home.tilePrescriptions'), subtitle: t('home.hintPrescriptions'), href: '/patient/prescriptions' },
      { key: 'ap', icon: 'calendar', title: t('home.tileAppointments'), subtitle: t('home.hintAppointments'), href: '/patient/appointments' },
      { key: 'health', icon: 'chart', title: t('health.title'), subtitle: t('health.hint'), href: '/patient/health' },
      { key: 'lab', icon: 'flask', title: t('home.tileResults'), subtitle: t('home.hintResults'), href: '/patient/record/labs' },
      { key: 'vax', icon: 'syringe', title: t('home.tileVaccinations'), subtitle: t('home.hintVaccinations'), href: '/patient/vaccinations' },
      { key: 'pmh', icon: 'heart', title: t('home.tileConditions'), subtitle: t('home.hintConditions'), href: '/patient/record/pmh' },
      { key: 'docs', icon: 'doc', title: t('home.tileDocuments'), subtitle: t('home.hintDocuments'), href: '/patient/record/docs' },
      { key: 'check', icon: 'shield', title: t('home.quickCheckMedicine'), subtitle: t('home.hintCheckMedicine'), href: '/patient/check-medicine' },
    ]} />
  );
  const quick = (
    <LinkList rows={[
      { key: 'book', icon: 'plus', title: t('home.quickBook'), onPress: () => router.push('/patient/book') },
      { key: 'renew', icon: 'pill', title: t('home.quickRenew'), onPress: () => router.navigate('/patient/prescriptions') },
      { key: 'msg', icon: 'message', title: t('home.quickMessage'), onPress: () => router.navigate('/patient/messages') },
      { key: 'rec', icon: 'record', title: t('home.quickRecord'), onPress: () => router.navigate('/patient/record') },
    ]} />
  );
  const sectionHead = (title: string, href?: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 }}>
      <SectionTitle>{title}</SectionTitle>
      {href ? <Pressable onPress={() => router.push(href as never)} accessibilityRole="link" style={{ minHeight: 32, justifyContent: 'flex-end' }}><Text variant="smallStrong" color={colors.link}>{t('dash.seeAll')}</Text></Pressable> : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgMid }}>
      {!wide ? <BrandBar right={accountButton} /> : null}
      <Screen maxWidth={1120} refreshing={profile.isRefetching} onRefresh={() => { void profile.refetch(); void appts.refetch(); void care.refetch(); void health.refetch(); }}>
        {wide ? <View style={{ alignItems: 'flex-end' }}>{accountButton}</View> : null}
        <GreetingCard p={p} name={name} />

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
              {sectionHead(t('dash.forYou'), '/patient/care')}
              {actionList}
              {glance ? sectionHead(t('dash.glance'), '/patient/health') : null}
              {glance}
              {sectionHead(t('home.yourHealth'))}
              {services}
            </View>
            <View style={{ flex: 2, gap: 16 }}>
              {nextCard}
              {emergency}
              <SectionTitle>{t('home.services')}</SectionTitle>
              {quick}
            </View>
          </View>
        ) : (
          <>
            {emergency}
            {sectionHead(t('dash.forYou'), '/patient/care')}
            {actionList}
            {nextCard}
            {glance ? sectionHead(t('dash.glance'), '/patient/health') : null}
            {glance}
            {sectionHead(t('home.yourHealth'))}
            {services}
            <SectionTitle>{t('home.services')}</SectionTitle>
            {quick}
          </>
        )}
        <Text variant="caption" color={colors.muted} align="center" style={{ marginTop: 8 }}>{d(t('common.demo'))}</Text>
      </Screen>
      <AccountMenu open={menu} onClose={() => setMenu(false)} />
      <PrivacySheet />
    </View>
  );
}
