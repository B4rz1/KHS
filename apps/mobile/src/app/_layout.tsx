import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, View, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LanguageProvider, useLang } from '@/lib/i18n';
import { SessionProvider } from '@/lib/session';
import { colors } from '@/ui';

/**
 * Web only: everything you can press shows the hand cursor and never selects its text (fast or repeated
 * clicks otherwise highlight words and look like typing), and the focus ring shows only for keyboard users.
 */
if (Platform.OS === 'web' && typeof document !== 'undefined' && !document.getElementById('khs-base-css')) {
  const roles = ['button', 'link', 'tab', 'radio', 'checkbox', 'switch', 'menuitem'].map((r) => `[role="${r}"]`);
  const css = document.createElement('style');
  css.id = 'khs-base-css';
  css.textContent = [
    `${roles.join(',')},${roles.map((r) => `${r} *`).join(',')}{cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}`,
    ':focus:not(:focus-visible){outline:none}',
    ':focus-visible{outline:3px solid rgba(16,185,129,.55);outline-offset:2px}',
    'html,body{-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility}',
  ].join('\n');
  document.head.appendChild(css);
}

/** Flips the whole layout for Sorani and Arabic without restarting the app. */
function Direction({ children }: { children: ReactNode }) {
  const { rtl, ready } = useLang();
  if (!ready) return <Boot />;
  return <View style={{ flex: 1, direction: rtl ? 'rtl' : 'ltr' }}>{children}</View>;
}

function Boot() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgMid }}>
      <ActivityIndicator color={colors.primary} size="large" />
    </View>
  );
}

export default function RootLayout() {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } }));
  const [fontsLoaded] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
    PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
  });
  if (!fontsLoaded) return <Boot />;
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={client}>
        <LanguageProvider>
          <SessionProvider>
            <Direction>
              <StatusBar style="dark" />
              <Stack screenOptions={{ headerShown: false, animation: Platform.OS === 'web' ? 'none' : 'slide_from_right', contentStyle: { backgroundColor: colors.bgMid } }} />
            </Direction>
          </SessionProvider>
        </LanguageProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
