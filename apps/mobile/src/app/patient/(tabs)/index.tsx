import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { EMERGENCY_NUMBER } from '@khs/shared';
import { useLang, useT } from '@/lib/i18n';
import { useAppointments, useProfile } from '@/lib/queries';
import { useSession } from '@/lib/session';
import { LinearGradient } from 'expo-linear-gradient';
import { Avatar, Button, Card, colors, ErrorView, Icon, IconTile, LinkList, Notice, Screen, SectionTitle, shadow, Text, useLayout } from '@/ui';
import { AccountMenu } from '@/features/AccountMenu';
import { PrivacySheet } from '@/features/PrivacySheet';
import { BrandBar } from '@/features/Shell';
import { initialsOf, personName } from '@/features/names';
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
      style={[{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingStart: 4, paddingEnd: 12, borderRadius: 22, borderWidth: 1, borderColor: wide ? colors.border : 'rgba(255,255,255,.25)', backgroundColor: wide ? colors.white : 'rgba(255,255,255,.1)' }, wide ? shadow(1) : null]}>
      <Avatar initials={initialsOf(name)} size={34} />
      <Text variant="smallStrong" color={wide ? colors.text : colors.white} numberOfLines={1} style={{ maxWidth: 160 }}>{wide ? name : ''}</Text>
      <Icon name="grid" color={wide ? colors.muted : colors.white} size={16} />
    </Pressable>
  );

  const emergency = (
    <LinearGradient colors={['#BE123C', '#DC2626', '#EA580C']} locations={[0, 0.6, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={{ borderRadius: 24, padding: 22, gap: 12, overflow: 'hidden', boxShadow: '0 16px 36px rgba(220,38,38,0.28)' } as object}>
      <View pointerEvents="none" style={{ position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,255,255,0.08)', top: -90, end: -70 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}><Icon name="ambulance" color={colors.white} size={24} /></View>
        <Text variant="h2" color={colors.white} style={{ flex: 1 }}>{t('home.emergencyTitle')}</Text>
      </View>
      <Text color="rgba(255,255,255,0.92)">{d(t('home.emergencyText'))}</Text>
      <Button title={t('home.sosTitle')} kind="sos" full icon={<Icon name="alert" color={colors.emergencyDark} size={18} strokeWidth={2.4} />} onPress={() => router.push('/patient/sos')} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Pressable onPress={() => void Linking.openURL(`tel:${EMERGENCY_NUMBER}`).catch(() => undefined)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, paddingHorizontal: 14, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' }}>
          <Icon name="phone" color={colors.white} size={16} /><Text variant="smallStrong" color={colors.white}>{d(t('sos.call122'))}</Text>
        </Pressable>
        <Pressable onPress={() => router.push('/patient/emergency-card')} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, paddingHorizontal: 14, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' }}>
          <Icon name="qr" color={colors.white} size={16} /><Text variant="smallStrong" color={colors.white}>{t('home.emergencyCard')}</Text>
        </Pressable>
      </View>
    </LinearGradient>
  );

  const nextCard = next ? (
    <Card level={2} style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <IconTile name="calendar" size={40} />
        <Text variant="smallStrong" color={colors.muted} style={{ flex: 1 }}>{t('home.nextAppointmentTitle')}</Text>
        <Text variant="caption" weight={700} color={next.facility.sector === 'PUBLIC' ? colors.okFg : colors.neutralFg} style={{ paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: next.facility.sector === 'PUBLIC' ? colors.okBg : colors.neutralBg, overflow: 'hidden' }}>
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
    <Card level={2} style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><IconTile name="calendar" size={40} /><Text variant="bodyStrong" style={{ flex: 1 }}>{t('home.noAppointments')}</Text></View>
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
      { key: 'find', icon: 'search', title: t('portal.navFind'), subtitle: t('portal.svcFindShort'), href: '/patient/find' },
      { key: 'explore', icon: 'globe', title: t('explore.title'), subtitle: t('explore.hint'), href: '/patient/explore' },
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
      <Screen topInset={wide} maxWidth={1120} refreshing={profile.isRefetching} onRefresh={() => { void profile.refetch(); void appts.refetch(); void care.refetch(); void health.refetch(); }}>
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
