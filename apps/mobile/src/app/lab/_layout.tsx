import { Platform } from 'react-native';
import { Stack } from 'expo-router';
import { useT } from '@/lib/i18n';
import { colors } from '@/ui';
import { AppShell } from '@/features/Shell';
import { StaffGate } from '@/features/StaffGate';

/** Laboratory portal: for laboratory staff only. */
export default function LabLayout() {
  const t = useT();
  return (
    <StaffGate roles={['LAB']}>
      <AppShell home="/lab" subtitle={t('lab.appName')} items={[{ href: '/lab', label: t('lab.worklist'), icon: 'flask' }]}>
        <Stack screenOptions={{ headerShown: false, animation: Platform.OS === 'web' ? 'none' : 'fade', contentStyle: { backgroundColor: colors.bgMid } }} />
      </AppShell>
    </StaffGate>
  );
}
