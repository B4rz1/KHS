import { useQuery } from '@tanstack/react-query';
import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';
import { useSession } from '@/lib/session';
import { Loading, Screen } from '@/ui';
import { homeFor, staffMe, type StaffMe } from './clinician';

/** Lets a staff portal open only for the roles it is for; anyone else is sent to their own portal. */
export function StaffGate({ roles, children }: { roles: StaffMe['role'][]; children: ReactNode }) {
  const { status } = useSession();
  const me = useQuery({ ...staffMe, enabled: status === 'clinician' });
  if (status === 'loading') return null;
  if (status !== 'clinician') return <Redirect href="/" />;
  if (!me.data) return <Screen><Loading /></Screen>;
  if (!roles.includes(me.data.role)) return <Redirect href={homeFor(me.data.role)} />;
  return <>{children}</>;
}
