import { Platform } from 'react-native';
import { Stack } from 'expo-router';
import { useT } from '@/lib/i18n';
import { colors } from '@/ui';
import { AppShell } from '@/features/Shell';
import { StaffGate } from '@/features/StaffGate';

/** Pharmacy portal: for pharmacists only. */
export default function PharmacyLayout() {
  const t = useT();
  return (
    <StaffGate roles={['PHARMACIST']}>
      <AppShell home="/pharmacy" subtitle={t('pharmacy.appName')} items={[
        { href: '/pharmacy', label: t('pharmacy.queue'), icon: 'pill' },
        { href: '/pharmacy/stock', label: t('stock.title'), icon: 'box' },
        { href: '/pharmacy/check', label: t('medcheck.title'), icon: 'shield' },
      ]}>
        <Stack screenOptions={{ headerShown: false, animation: Platform.OS === 'web' ? 'none' : 'fade', contentStyle: { backgroundColor: colors.bgMid } }} />
      </AppShell>
    </StaffGate>
  );
}
