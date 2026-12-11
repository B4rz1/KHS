import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useLang } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { colors } from '@/ui';

/** Decides where the app opens. */
export default function Index() {
  const { status } = useSession();
  const { chosen } = useLang();
  if (status === 'loading') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (status === 'patient') return <Redirect href="/splash" />;
  if (status === 'clinician') return <Redirect href="/staff" />;
  if (!chosen) return <Redirect href="/welcome" />;
  // The app opens on sign-in: everything else is inside the account.
  return <Redirect href="/sign-in" />;
}
