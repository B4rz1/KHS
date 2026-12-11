import { Platform } from 'react-native';
import { Redirect, Stack } from 'expo-router';
import { useT } from '@/lib/i18n';
import { useConversations } from '@/lib/queries';
import { useSession } from '@/lib/session';
import { colors } from '@/ui';
import { AppShell } from '@/features/Shell';

/** Patient area. Clinician accounts can never open it. */
export default function PatientLayout() {
  const { status } = useSession();
  if (status === 'loading') return null;
  if (status !== 'patient') return <Redirect href="/" />;
  return <PatientFrame />;
}

function PatientFrame() {
  const t = useT();
  const convos = useConversations();
  const unread = convos.data?.reduce((n, c) => n + c.unread, 0) ?? 0;
  return (
    <AppShell
      home="/patient"
      groups={[
        { items: [
          { href: '/patient', label: t('tabs.home'), icon: 'home' },
          { href: '/patient/messages', label: t('tabs.messages'), icon: 'message', badge: unread || undefined, match: ['/patient/conversation'] },
        ] },
        { title: t('nav.groupHealth'), items: [
          { href: '/patient/record', label: t('record.title'), icon: 'record', match: ['/patient/pacs'] },
          { href: '/patient/timeline', label: t('timeline.title'), icon: 'layers' },
          { href: '/patient/health', label: t('health.title'), icon: 'chart' },
          { href: '/patient/vaccinations', label: t('vax.title'), icon: 'syringe' },
        ] },
        { title: t('nav.groupCare'), items: [
          { href: '/patient/appointments', label: t('tabs.appointments'), icon: 'calendar', match: ['/patient/book'] },
          { href: '/patient/care', label: t('home.tileCare'), icon: 'activity' },
          { href: '/patient/prescriptions', label: t('tabs.prescriptions'), icon: 'pill' },
          { href: '/patient/check-medicine', label: t('home.quickCheckMedicine'), icon: 'shield' },
        ] },
        { title: t('nav.groupRegion'), items: [
          { href: '/patient/explore', label: t('explore.title'), icon: 'globe' },
          { href: '/patient/find', label: t('portal.navFind'), icon: 'search', match: ['/patient/facility'] },
        ] },
        { title: t('nav.groupAccount'), items: [
          { href: '/patient/emergency-card', label: t('home.emergencyCard'), icon: 'medkit' },
          { href: '/patient/sharing', label: t('sharing.title'), icon: 'lock' },
          { href: '/patient/profile', label: t('menu.profile'), icon: 'user' },
          { href: '/patient/subscription', label: t('menu.subscription'), icon: 'card' },
          { href: '/patient/privacy', label: t('menu.privacy'), icon: 'doc' },
        ] },
      ]}
    >
      <Stack screenOptions={{ headerShown: false, animation: Platform.OS === 'web' ? 'none' : 'fade', contentStyle: { backgroundColor: colors.bgMid } }} />
    </AppShell>
  );
}
