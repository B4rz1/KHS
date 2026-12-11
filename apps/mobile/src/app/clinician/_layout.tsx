import { useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StaffGate } from '@/features/StaffGate';
import { useT } from '@/lib/i18n';
import { colors } from '@/ui';
import { clinicianInbox } from '@/features/clinician';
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
  return (
    <AppShell
      home="/clinician"
      subtitle={t('clinician.appName')}
      items={[
        { href: '/clinician', label: t('clinician.tabClinic'), icon: 'stethoscope', match: ['/clinician/patient'] },
        { href: '/clinician/availability', label: t('clinician.tabAvailability'), icon: 'calendar' },
        { href: '/clinician/referrals', label: t('clinician.tabReferrals'), icon: 'forward' },
        { href: '/clinician/requests', label: t('clinician.tabRequests'), icon: 'pill' },
        { href: '/clinician/messages', label: t('clinician.tabMessages'), icon: 'message', badge: unread || undefined, match: ['/clinician/conversation'] },
      ]}
    >
      <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: colors.bgMid } }} />
    </AppShell>
  );
}
