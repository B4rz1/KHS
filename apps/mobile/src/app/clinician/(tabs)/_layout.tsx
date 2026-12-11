import { useQuery } from '@tanstack/react-query';
import { Tabs } from 'expo-router/js-tabs';
import { useT } from '@/lib/i18n';
import { TabBar } from '@/features/TabBar';
import { useLayout } from '@/ui';
import { clinicianInbox } from '@/features/clinician';

export default function ClinicianTabs() {
  const t = useT();
  const { wide } = useLayout();
  const inbox = useQuery(clinicianInbox);
  const unread = inbox.data?.reduce((n, c) => n + c.unread, 0) ?? 0;
  const items = [
    { name: 'index', label: t('clinician.tabClinic'), icon: 'stethoscope' as const },
    { name: 'availability', label: t('clinician.tabAvailability'), icon: 'calendar' as const },
    { name: 'referrals', label: t('clinician.tabReferrals'), icon: 'forward' as const },
    { name: 'requests', label: t('clinician.tabRequests'), icon: 'pill' as const },
    { name: 'messages', label: t('clinician.tabMessages'), icon: 'message' as const, badge: unread || undefined },
  ];
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ state, navigateToTab }) => wide ? null : (
        <TabBar
          items={items}
          active={state.routes[state.index]?.name ?? 'index'}
          onPress={(name) => {
            const route = state.routes.find((r) => r.name === name);
            if (route) navigateToTab(route.key);
          }}
        />
      )}
    >
      {items.map((i) => (
        <Tabs.Screen key={i.name} name={i.name} options={{ title: i.label }} />
      ))}
    </Tabs>
  );
}
