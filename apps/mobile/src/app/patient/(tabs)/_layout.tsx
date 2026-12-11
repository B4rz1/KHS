import { Tabs } from 'expo-router/js-tabs';
import { useT } from '@/lib/i18n';
import { useConversations } from '@/lib/queries';
import { TabBar } from '@/features/TabBar';
import { useLayout } from '@/ui';

export default function PatientTabs() {
  const t = useT();
  const { wide } = useLayout();
  const convos = useConversations();
  const unread = convos.data?.reduce((n, c) => n + c.unread, 0) ?? 0;
  const items = [
    { name: 'index', label: t('tabs.home'), icon: 'home' as const },
    { name: 'appointments', label: t('tabs.appointments'), icon: 'calendar' as const },
    { name: 'prescriptions', label: t('tabs.prescriptions'), icon: 'pill' as const },
    { name: 'messages', label: t('tabs.messages'), icon: 'message' as const, badge: unread || undefined },
    { name: 'record', label: t('tabs.record'), icon: 'record' as const },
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
