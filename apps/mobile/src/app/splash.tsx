import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Pressable, View } from 'react-native';
import { useT } from '@/lib/i18n';
import { colors, Flag, Text } from '@/ui';

const DURATION = 2000;

/** Short brand screen after sign-in (2 seconds, tap to skip). */
export default function Splash() {
  const t = useT();
  const done = useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    router.replace('/patient');
  };
  useEffect(() => {
    const id = setTimeout(finish, DURATION);
    return () => clearTimeout(id);
  }, []);
  return (
    <Pressable onPress={finish} accessibilityRole="button" accessibilityLabel={t('splash.skip')} style={{ flex: 1, backgroundColor: colors.headerFrom, alignItems: 'center', justifyContent: 'center', gap: 20 }}>
      <Flag width={120} label={t('brand.flagLabel')} />
      <View style={{ alignItems: 'center', gap: 6 }}>
        <Text variant="display" color={colors.white} align="center" style={{ letterSpacing: 3 }}>{t('brand.khs')}</Text>
        <Text variant="title" color="rgba(255,255,255,.92)" align="center">{t('brand.system')}</Text>
        <Text color="rgba(255,255,255,.8)" align="center">{t('brand.slogan')}</Text>
      </View>
    </Pressable>
  );
}
