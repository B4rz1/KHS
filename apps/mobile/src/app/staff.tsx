import { useQuery } from '@tanstack/react-query';
import { Redirect } from 'expo-router';
import { useSession } from '@/lib/session';
import { ErrorView, Loading, Screen } from '@/ui';
import { homeFor, staffMe } from '@/features/clinician';

/** After staff sign-in: open the clinician, pharmacy or laboratory portal for this person's role. */
export default function StaffHome() {
  const { status } = useSession();
  const me = useQuery({ ...staffMe, enabled: status === 'clinician' });
  if (status === 'loading') return null;
  if (status !== 'clinician') return <Redirect href="/" />;
  if (me.isError) return <Screen><ErrorView onRetry={() => void me.refetch()} /></Screen>;
  if (!me.data) return <Screen><Loading /></Screen>;
  return <Redirect href={homeFor(me.data.role)} />;
}
