import { Platform } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StaffGate } from '@/features/StaffGate';
import { useT } from '@/lib/i18n';
import { colors } from '@/ui';
import { clinicianInbox, staffMe } from '@/features/clinician';
import { AppShell } from '@/features/Shell';

/** Clinician area. Patient accounts can never open it. */
export default function ClinicianLayout() {
  return (
    <StaffGate roles={['DOCTOR', 'NURSE']}>
      <ClinicianFrame />
    </StaffGate>
  );
}

function ClinicianFrame() {
  const t = useT();
  const inbox = useQuery(clinicianInbox);
  const unread = inbox.data?.reduce((n, c) => n + c.unread, 0) ?? 0;
  const me = useQuery(staffMe);
  const hospital = me.data?.facility?.kind === 'HOSPITAL';
  return (
    <AppShell
      home="/clinician"
      subtitle={t('clinician.appName')}
      groups={[
        { items: [
          { href: '/clinician', label: t('clinician.tabClinic'), icon: 'stethoscope', match: ['/clinician/patient'] },
          { href: '/clinician/messages', label: t('clinician.tabMessages'), icon: 'message', badge: unread || undefined, match: ['/clinician/conversation'] },
        ] },
        ...(hospital ? [{ title: t('nav.groupHospital'), items: [
          { href: '/clinician/emergency', label: t('hospital.edTitle'), icon: 'ambulance' as const },
          { href: '/clinician/wards', label: t('hospital.wardsTitle'), icon: 'bed' as const },
        ] }] : []),
        { title: t('nav.groupRegion'), items: [
          { href: '/clinician/explore', label: t('explore.title'), icon: 'globe' },
          { href: '/clinician/find', label: t('portal.navFind'), icon: 'search', match: ['/clinician/facility'] },
        ] },
        { title: t('nav.groupWork'), items: [
          { href: '/clinician/referrals', label: t('clinician.tabReferrals'), icon: 'send' },
          { href: '/clinician/requests', label: t('clinician.tabRequests'), icon: 'pill' },
          { href: '/clinician/availability', label: t('clinician.tabAvailability'), icon: 'calendar' },
        ] },
        { title: t('nav.groupRules'), items: [
          { href: '/clinician/access', label: t('access.myAccess'), icon: 'lock' },
        ] },
      ]}
    >
      <Stack screenOptions={{ headerShown: false, animation: Platform.OS === 'web' ? 'none' : 'fade', contentStyle: { backgroundColor: colors.bgMid } }} />
    </AppShell>
  );
}
