import { Platform } from 'react-native';
import { Stack } from 'expo-router';
import { useT } from '@/lib/i18n';
import { colors } from '@/ui';
import { AppShell } from '@/features/Shell';
import { StaffGate } from '@/features/StaffGate';

/** Ministry of Health portal. */
export default function MinistryLayout() {
  const t = useT();
  return (
    <StaffGate roles={['MINISTRY']}>
      <AppShell
        home="/ministry"
        subtitle={t('ministry.appName')}
        items={[
          { href: '/ministry', label: t('ministry.overview'), icon: 'chart' },
          { href: '/ministry/facilities', label: t('ministry.facilities'), icon: 'building' },
          { href: '/ministry/staff', label: t('ministry.staff'), icon: 'users' },
          { href: '/ministry/medicines', label: t('ministry.medicines'), icon: 'pill' },
          { href: '/ministry/surveillance', label: t('ministry.surveillance'), icon: 'activity' },
          { href: '/ministry/access', label: t('access.auditTitle'), icon: 'lock' },
        ]}
      >
        <Stack screenOptions={{ headerShown: false, animation: Platform.OS === 'web' ? 'none' : 'fade', contentStyle: { backgroundColor: colors.bgMid } }} />
      </AppShell>
    </StaffGate>
  );
}
