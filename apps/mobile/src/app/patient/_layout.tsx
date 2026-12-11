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
      items={[
        { href: '/patient', label: t('tabs.home'), icon: 'home' },
        { href: '/patient/appointments', label: t('tabs.appointments'), icon: 'calendar', match: ['/patient/book'] },
        { href: '/patient/prescriptions', label: t('tabs.prescriptions'), icon: 'pill' },
        { href: '/patient/messages', label: t('tabs.messages'), icon: 'message', badge: unread || undefined, match: ['/patient/conversation'] },
        { href: '/patient/record', label: t('record.title'), icon: 'record', match: ['/patient/pacs'] },
      ]}
      extra={[
        { href: '/patient/care', label: t('home.tileCare'), icon: 'activity' },
        { href: '/patient/health', label: t('health.title'), icon: 'chart' },
        { href: '/patient/vaccinations', label: t('vax.title'), icon: 'syringe' },
        { href: '/patient/check-medicine', label: t('home.quickCheckMedicine'), icon: 'shield' },
        { href: '/patient/emergency-card', label: t('home.emergencyCard'), icon: 'medkit' },
        { href: '/patient/profile', label: t('menu.profile'), icon: 'user' },
        { href: '/patient/subscription', label: t('menu.subscription'), icon: 'card' },
        { href: '/patient/privacy', label: t('menu.privacy'), icon: 'shield' },
      ]}
    >
      <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: colors.bgMid } }} />
    </AppShell>
  );
}
