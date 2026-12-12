import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { EMERGENCY_NUMBER } from '@khs/shared';
import { useLang, useT } from '@/lib/i18n';
import { useAppointments, useConversations, useProfile } from '@/lib/queries';
import { useSession } from '@/lib/session';
import { LinearGradient } from 'expo-linear-gradient';
import { Avatar, Button, Card, colors, ErrorView, Icon, IconTile, Notice, Screen, SectionTitle, shadow, Text, transition, useLayout } from '@/ui';
import { AccountMenu } from '@/features/AccountMenu';
import { PrivacySheet } from '@/features/PrivacySheet';
import { BrandBar } from '@/features/Shell';
import { initialsOf, personName } from '@/features/names';
import { GreetingCard } from '@/features/GreetingCard';
import { useMyCare, useMyHealth } from '@/features/health';
import { ActionCards, EmergencyStrip, HealthGlance, NextAppointment, QuickActions, ServiceGrid, useActions } from '@/features/PatientDashboard';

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

  const convos = useConversations();
  const unread = convos.data?.reduce((n, c) => n + c.unread, 0) ?? 0;
  const accountButton = (
    <Pressable onPress={() => setMenu(true)} accessibilityRole="button" accessibilityLabel={t('menu.open')} accessibilityState={{ expanded: menu }}
      style={(s) => [{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingStart: 4, paddingEnd: 12, borderRadius: 22, borderWidth: 1, borderColor: wide ? colors.border : 'rgba(255,255,255,.25)', backgroundColor: wide ? ((s as { hovered?: boolean }).hovered ? colors.bgMid : colors.white) : 'rgba(255,255,255,.1)' }, wide ? shadow(1) : null, transition]}>
      <Avatar initials={initialsOf(name)} size={34} />
      {wide ? <Text variant="smallStrong" color={colors.text} numberOfLines={1} style={{ maxWidth: 160 }}>{name}</Text> : null}
      <Icon name="grid" color={wide ? colors.muted : colors.white} size={16} />
    </Pressable>
  );
  const bell = (
    <Pressable onPress={() => router.navigate('/patient/messages')} accessibilityRole="link" accessibilityLabel={unread ? `${t('home.notifications')}: ${d(String(unread))}` : t('home.notifications')}
      style={(s) => [{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: wide ? colors.border : 'rgba(255,255,255,.25)', backgroundColor: wide ? ((s as { hovered?: boolean }).hovered ? colors.bgMid : colors.white) : 'rgba(255,255,255,.1)' }, wide ? shadow(1) : null, transition]}>
      <Icon name="bell" color={wide ? colors.text : colors.white} size={19} />
      {unread ? (
        <View style={{ position: 'absolute', top: -2, end: -2, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: colors.emergency, borderWidth: 2, borderColor: wide ? colors.white : colors.headerMid, alignItems: 'center', justifyContent: 'center' }}>
          <Text variant="caption" weight={700} color={colors.white} style={{ fontSize: 11, lineHeight: 14 }}>{d(String(unread))}</Text>
        </View>
      ) : null}
    </Pressable>
  );
  // PC: a search box, notifications and the account menu along the top, in place of a lone account button.
  const topBar = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Pressable onPress={() => router.push('/patient/find')} accessibilityRole="search" accessibilityLabel={t('home.searchHint')}
        style={(s) => [{ flex: 1, maxWidth: 520, minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, borderRadius: 23, borderWidth: 1, borderColor: (s as { hovered?: boolean }).hovered ? colors.primary : colors.border, backgroundColor: colors.white }, shadow(1), transition]}>
        <Icon name="search" color={colors.muted} size={18} />
        <Text color={colors.muted} numberOfLines={1} style={{ flex: 1 }}>{t('home.searchHint')}</Text>
      </Pressable>
      <View style={{ flex: 1 }} />
      {bell}
      {accountButton}
    </View>
  );

  const call122 = () => void Linking.openURL(`tel:${EMERGENCY_NUMBER}`).catch(() => undefined);
  const emergency = (
    <LinearGradient colors={['#B91C1C', '#E3232C', '#F05A28']} locations={[0, 0.6, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={{ borderRadius: 24, padding: 22, gap: 12, overflow: 'hidden', boxShadow: '0 16px 36px rgba(220,38,38,0.28)' } as object}>
      <View pointerEvents="none" style={{ position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,255,255,0.08)', top: -90, end: -70 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}><Icon name="ambulance" color={colors.white} size={24} /></View>
        <Text variant="h2" color={colors.white} style={{ flex: 1 }}>{t('home.emergencyTitle')}</Text>
      </View>
      <Text color="rgba(255,255,255,0.92)">{d(t('home.emergencyText'))}</Text>
      <Button title={t('home.sosTitle')} kind="sos" full icon={<Icon name="alert" color={colors.emergencyDark} size={18} strokeWidth={2.4} />} onPress={() => router.push('/patient/sos')} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Pressable onPress={call122} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, paddingHorizontal: 14, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' }}>
          <Icon name="phone" color={colors.white} size={16} /><Text variant="smallStrong" color={colors.white}>{d(t('sos.call122'))}</Text>
        </Pressable>
        <Pressable onPress={() => router.push('/patient/emergency-card')} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, paddingHorizontal: 14, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' }}>
          <Icon name="qr" color={colors.white} size={16} /><Text variant="smallStrong" color={colors.white}>{t('home.emergencyCard')}</Text>
        </Pressable>
      </View>
    </LinearGradient>
  );

  const nextCard = next ? <NextAppointment a={next} /> : appts.isSuccess ? (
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
  const sectionHead = (title: string, href?: string) => (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 }}>
      <SectionTitle>{title}</SectionTitle>
      {href ? <Pressable onPress={() => router.push(href as never)} accessibilityRole="link" style={{ minHeight: 32, justifyContent: 'flex-end' }}><Text variant="smallStrong" color={colors.link}>{t('dash.seeAll')}</Text></Pressable> : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgMid }}>
      {!wide ? <BrandBar right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>{bell}{accountButton}</View>} /> : null}
      <Screen topInset={wide} maxWidth={1120} refreshing={profile.isRefetching} onRefresh={() => { void profile.refetch(); void appts.refetch(); void care.refetch(); void health.refetch(); }}>
        {wide ? topBar : null}
        <GreetingCard p={p} name={name} />
        <QuickActions />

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
              {sectionHead(t('home.yourHealth'))}
              {services}
            </View>
            <View style={{ flex: 2, gap: 16 }}>
              {nextCard}
              {emergency}
              {health.data ? sectionHead(t('dash.glance'), '/patient/health') : null}
              {health.data ? <HealthGlance h={health.data} compact /> : null}
            </View>
          </View>
        ) : (
          <>
            <EmergencyStrip onCall={call122} />
            {sectionHead(t('dash.forYou'), '/patient/care')}
            {actionList}
            {nextCard}
            {glance ? sectionHead(t('dash.glance'), '/patient/health') : null}
            {glance}
            {sectionHead(t('home.yourHealth'))}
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
