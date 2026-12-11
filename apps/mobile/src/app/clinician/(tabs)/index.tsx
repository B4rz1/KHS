import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { api } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { Avatar, Card, Chip, colors, ErrorView, FadeUp, Field, Flag, Icon, Loading, PressableScale, Screen, SectionTitle, Stat, StatGrid, Text, useLayout } from '@/ui';
import { initialsOf } from '@/features/names';
import { clinicianInbox, clinicianMe, clinicianRx, clinicianSchedule, dobIso, staffMe } from '@/features/clinician';
import { hospitalSummary } from '@/features/hospital';
import { LinkList } from '@/ui';
import { Row } from '@/features/controls';

const MODE_KEY: Record<string, string> = { IN_PERSON: 'clinician.inPerson', PHONE: 'clinician.phone', VIDEO: 'clinician.videoVisit' };

/** Today's clinic and patient search. */
export default function Clinic() {
  const t = useT();
  const { tc, time, date, d } = useLang();
  const { signOut } = useSession();
  const { wide, desktop } = useLayout();
  const me = useQuery(clinicianMe);
  const sched = useQuery(clinicianSchedule);
  const staff = useQuery(staffMe);
  const isHospital = staff.data?.facility?.kind === 'HOSPITAL';
  const hs = useQuery({ ...hospitalSummary, enabled: isHospital });
  const rx = useQuery(clinicianRx);
  const inbox = useQuery(clinicianInbox);
  const refs = useQuery({ queryKey: ['clinician', 'referrals', 'open'], queryFn: () => api<unknown[]>('/clinician/referrals?status=open') });
  const rxWaiting = rx.data?.filter((r) => r.status === 'WAITING').length ?? 0;
  const unread = inbox.data?.reduce((n, c) => n + c.unread, 0) ?? 0;
  const [q, setQ] = useState('');
  const search = useQuery({
    queryKey: ['clinician', 'search', q],
    enabled: q.trim().length >= 2,
    queryFn: () => api<{ id: string; fullName: string; khsId: string; dateOfBirth: string; sex: string }[]>(`/clinician/patients?q=${encodeURIComponent(q.trim())}`),
  });

  return (
    <Screen maxWidth={1200} refreshing={sched.isRefetching} onRefresh={() => void sched.refetch()}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {!wide ? <Flag width={36} /> : null}
        <View style={{ flex: 1 }}>
          <Text variant="overline" color={colors.primary}>{t('clinician.appName')}</Text>
          {me.data ? <Text variant="h2">{tc(me.data.fullName)}</Text> : null}
          {me.data?.facility ? <Text variant="small" color={colors.muted}>{tc(`${me.data.facility.name}, ${me.data.facility.city}`)}</Text> : null}
        </View>
      </View>
      <StatGrid>
        <Stat icon="calendar" tone="good" label={sched.data && !sched.data.isToday ? t('dash.nextClinicPatients') : t('dash.patientsToday')} value={d(String(sched.data?.items.length ?? 0))} />
        <Stat icon="pill" tone={rxWaiting ? 'warn' : 'default'} label={t('dash.rxToApprove')} value={d(String(rxWaiting))} onPress={() => router.navigate('/clinician/requests')} />
        <Stat icon="send" tone={refs.data?.length ? 'warn' : 'default'} label={t('dash.referralsToDecide')} value={d(String(refs.data?.length ?? 0))} onPress={() => router.navigate('/clinician/referrals')} />
        <Stat icon="message" tone={unread ? 'bad' : 'default'} label={t('dash.unreadMessages')} value={d(String(unread))} onPress={() => router.navigate('/clinician/messages')} />
        {isHospital && hs.data ? <Stat icon="ambulance" tone={hs.data.overTarget ? 'bad' : 'default'} label={t('hospital.edTitle')} value={d(String(hs.data.waiting))} hint={t('hospital.edLine', { waiting: d(String(hs.data.waiting)), over: d(String(hs.data.overTarget)) })} onPress={() => router.push('/clinician/emergency')} /> : null}
        {isHospital && hs.data ? <Stat icon="bed" tone="good" label={t('hospital.freeBeds')} value={d(String(hs.data.free))} hint={t('hospital.ofBeds', { n: d(String(hs.data.beds)) })} onPress={() => router.push('/clinician/wards')} /> : null}
      </StatGrid>
      {desktop ? (
        <View style={{ flexDirection: 'row', gap: 24, alignItems: 'flex-start' }}>
          <View style={{ flex: 3, gap: 12 }}>
            <SectionTitle>{sched.data && !sched.data.isToday ? `${t('clinician.nextClinic')} · ${date(sched.data.date)}` : t('clinician.today')}</SectionTitle>
            {sched.isLoading ? <Loading /> : sched.isError ? <ErrorView onRetry={() => void sched.refetch()} /> : null}
            {sched.data ? <Text variant="small" color={colors.muted}>{d(`${sched.data.items.length}`)} {t('clinician.patients')}</Text> : null}
            {sched.data?.items.length === 0 ? <Text color={colors.muted}>{t('clinician.noPatients')}</Text> : null}
            {sched.data?.items.map((it, i) => (
              <FadeUp key={it.appointmentId} index={i}>
                <PressableScale onPress={() => router.push(`/clinician/patient/${it.patient.id}`)} accessibilityRole="button" accessibilityLabel={tc(it.patient.fullName)}>
                  <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                    <View style={{ width: 56, alignItems: 'center' }}>
                      <Text variant="title" color={colors.primary}>{time(it.start)}</Text>
                    </View>
                    <Avatar initials={initialsOf(tc(it.patient.fullName))} size={40} bg={colors.primaryTint} fg={colors.primaryDeeper} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text variant="bodyStrong">{tc(it.patient.fullName)}</Text>
                      {it.reason ? <Text variant="small" color={colors.muted} numberOfLines={1}>{tc(it.reason)}</Text> : null}
                      <Chip label={t(MODE_KEY[it.mode] ?? 'clinician.inPerson')} tone={it.mode === 'VIDEO' ? 'INFO' : 'NEUTRAL'} />
                    </View>
                    <Icon name="forward" color={colors.muted} size={18} />
                  </Card>
                </PressableScale>
              </FadeUp>
            ))}
          </View>
          <View style={{ flex: 2, gap: 12 }}>
            {isHospital && hs.data ? (
              <LinkList rows={[
                { key: 'ed', icon: 'ambulance', title: t('hospital.edTitle'), subtitle: t('hospital.edLine', { waiting: d(String(hs.data.waiting)), over: d(String(hs.data.overTarget)) }), onPress: () => router.push('/clinician/emergency') },
                { key: 'wards', icon: 'bed', title: t('hospital.wardsTitle'), subtitle: t('hospital.wardsLine', { free: d(String(hs.data.free)), total: d(String(hs.data.beds)) }), onPress: () => router.push('/clinician/wards') },
              ]} />
            ) : null}
            <Field label={t('clinician.search')} value={q} onChangeText={setQ} placeholder={t('clinician.searchPlaceholder')} />
            {q.trim().length >= 2 ? (
              <View style={{ gap: 8 }}>
                {search.isLoading ? <Loading /> : null}
                {search.data?.length === 0 ? <Text color={colors.muted}>{t('clinician.noResults')}</Text> : null}
                {search.data?.map((p) => (
                  <Row key={p.id} title={tc(p.fullName)} subtitle={`${date(dobIso(p.dateOfBirth))} · ${d(p.khsId)}`} icon="user" onPress={() => router.push(`/clinician/patient/${p.id}`)} />
                ))}
              </View>
            ) : null}

          </View>
        </View>
      ) : (
        <>
      <LinkList rows={[
        ...(isHospital && hs.data ? [
          { key: 'ed', icon: 'ambulance' as const, title: t('hospital.edTitle'), subtitle: t('hospital.edLine', { waiting: d(String(hs.data.waiting)), over: d(String(hs.data.overTarget)) }), onPress: () => router.push('/clinician/emergency') },
          { key: 'wards', icon: 'bed' as const, title: t('hospital.wardsTitle'), subtitle: t('hospital.wardsLine', { free: d(String(hs.data.free)), total: d(String(hs.data.beds)) }), onPress: () => router.push('/clinician/wards') },
        ] : []),
        { key: 'access', icon: 'lock' as const, title: t('access.myAccess'), subtitle: t('access.mySubtitleShort'), onPress: () => router.push('/clinician/access') },
      ]} />
      <Field label={t('clinician.search')} value={q} onChangeText={setQ} placeholder={t('clinician.searchPlaceholder')} />
      {q.trim().length >= 2 ? (
        <View style={{ gap: 8 }}>
          {search.isLoading ? <Loading /> : null}
          {search.data?.length === 0 ? <Text color={colors.muted}>{t('clinician.noResults')}</Text> : null}
          {search.data?.map((p) => (
            <Row key={p.id} title={tc(p.fullName)} subtitle={`${date(dobIso(p.dateOfBirth))} · ${d(p.khsId)}`} icon="user" onPress={() => router.push(`/clinician/patient/${p.id}`)} />
          ))}
        </View>
      ) : null}

      <SectionTitle>{sched.data && !sched.data.isToday ? `${t('clinician.nextClinic')} · ${date(sched.data.date)}` : t('clinician.today')}</SectionTitle>
      {sched.isLoading ? <Loading /> : sched.isError ? <ErrorView onRetry={() => void sched.refetch()} /> : null}
      {sched.data ? <Text variant="small" color={colors.muted}>{d(`${sched.data.items.length}`)} {t('clinician.patients')}</Text> : null}
      {sched.data?.items.length === 0 ? <Text color={colors.muted}>{t('clinician.noPatients')}</Text> : null}
      {sched.data?.items.map((it, i) => (
        <FadeUp key={it.appointmentId} index={i}>
          <PressableScale onPress={() => router.push(`/clinician/patient/${it.patient.id}`)} accessibilityRole="button" accessibilityLabel={tc(it.patient.fullName)}>
            <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <View style={{ width: 56, alignItems: 'center' }}>
                <Text variant="title" color={colors.primary}>{time(it.start)}</Text>
              </View>
              <Avatar initials={initialsOf(tc(it.patient.fullName))} size={40} bg={colors.primaryTint} fg={colors.primaryDeeper} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text variant="bodyStrong">{tc(it.patient.fullName)}</Text>
                {it.reason ? <Text variant="small" color={colors.muted} numberOfLines={1}>{tc(it.reason)}</Text> : null}
                <Chip label={t(MODE_KEY[it.mode] ?? 'clinician.inPerson')} tone={it.mode === 'VIDEO' ? 'INFO' : 'NEUTRAL'} />
              </View>
              <Icon name="forward" color={colors.muted} size={18} />
            </Card>
          </PressableScale>
        </FadeUp>
      ))}
        </>
      )}
      {!wide ? <Row title={t('menu.signOut')} icon="logout" danger onPress={() => void signOut().then(() => router.replace('/clinician-sign-in'))} /> : null}
    </Screen>
  );
}
