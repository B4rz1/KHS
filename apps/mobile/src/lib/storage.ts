import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const isWeb = Platform.OS === 'web';

/** Small preferences (language, cookie choices). */
export const prefs = {
  async get(key: string): Promise<string | null> {
    if (isWeb) return globalThis.localStorage?.getItem(key) ?? null;
    return AsyncStorage.getItem(key);
  },
  async set(key: string, value: string): Promise<void> {
    if (isWeb) return void globalThis.localStorage?.setItem(key, value);
    await AsyncStorage.setItem(key, value);
  },
  async remove(key: string): Promise<void> {
    if (isWeb) return void globalThis.localStorage?.removeItem(key);
    await AsyncStorage.removeItem(key);
  },
};

/**
 * Secrets (session tokens). Device secure store on phones.
 * Web falls back to localStorage. TODO(hardening): move web sessions to httpOnly cookies.
 */
export const secure = {
  async get(key: string): Promise<string | null> {
    if (isWeb) return globalThis.localStorage?.getItem(key) ?? null;
    return SecureStore.getItemAsync(key);
  },
  async set(key: string, value: string): Promise<void> {
    if (isWeb) return void globalThis.localStorage?.setItem(key, value);
    await SecureStore.setItemAsync(key, value);
  },
  async remove(key: string): Promise<void> {
    if (isWeb) return void globalThis.localStorage?.removeItem(key);
    await SecureStore.deleteItemAsync(key);
  },
};

export const KEYS = {
  language: 'khs.language',
  session: 'khs.session',
  cookies: 'khs.cookies',
  actingFor: 'khs.actingFor',
  /** '1' when the person chose not to see the Kurdistan intro after sign-in. */
  introOff: 'khs.introOff',
  /** '1' when the person closed the "Add KHS to your Home Screen" card. */
  installHintOff: 'khs.installHintOff',
} as const;
