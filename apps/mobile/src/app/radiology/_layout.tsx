import { Platform } from 'react-native';
import { Stack, usePathname } from 'expo-router';
import { useT } from '@/lib/i18n';
import { colors } from '@/ui';
import { AppShell } from '@/features/Shell';
import { StaffGate } from '@/features/StaffGate';

/** Radiology portal: for radiologists and radiographers. */
export default function RadiologyLayout() {
  const t = useT();
  const path = usePathname();
  const stack = <Stack screenOptions={{ headerShown: false, animation: Platform.OS === 'web' ? 'none' : 'fade', contentStyle: { backgroundColor: colors.bgMid } }} />;
  // The image viewer uses the whole screen, without the side menu.
  if (path.startsWith('/radiology/viewer')) return <StaffGate roles={['RADIOLOGY']}>{stack}</StaffGate>;
  return (
    <StaffGate roles={['RADIOLOGY']}>
      <AppShell home="/radiology" subtitle={t('radiology.appName')} items={[{ href: '/radiology', label: t('lab.worklist'), icon: 'xray', match: ['/radiology/order', '/radiology/viewer'] }]}>
        <Stack screenOptions={{ headerShown: false, animation: Platform.OS === 'web' ? 'none' : 'fade', contentStyle: { backgroundColor: colors.bgMid } }} />
      </AppShell>
    </StaffGate>
  );
}
