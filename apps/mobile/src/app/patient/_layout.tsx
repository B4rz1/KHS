import { Redirect, Stack } from 'expo-router';
import { useSession } from '@/lib/session';
import { colors } from '@/ui';

/** Patient area. Clinician accounts can never open it. */
export default function PatientLayout() {
  const { status } = useSession();
  if (status === 'loading') return null;
  if (status !== 'patient') return <Redirect href="/" />;
  return <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: colors.bgMid } }} />;
}
