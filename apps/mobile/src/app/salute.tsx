import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Pressable, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useT } from '@/lib/i18n';
import { colors, Stripe, Text, useTicker } from '@/ui';
import { Peshmerga, WavingFlag } from '@/features/scenes';

const TOTAL = 9000;

/** Shown every time the app opens when the occupation is Peshmerga (can be turned off in Profile). */
export default function Salute() {
  const t = useTicker(true, 30);
  const tr = useT();
  const done = useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    router.replace('/patient');
  };
  useEffect(() => {
    if (t >= TOTAL) finish();
  });
  const salute = Math.min(1, Math.max(0, (t - 600) / 1200));
  const textIn = Math.min(1, Math.max(0, (t - 2000) / 800));
  return (
    <Pressable style={{ flex: 1 }} onPress={finish} accessibilityRole="button" accessibilityLabel={tr('splash.tapToSkip')}>
      <LinearGradient colors={['#2F3A1E', '#4A5A2C', '#1F3A2A']} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 18 }}>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0 }}><Stripe /></View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <Peshmerga size={240} salute={salute} />
          <View style={{ marginTop: 10, marginStart: -10 }}>
            <View style={{ width: 4, height: 190, backgroundColor: '#C9B48A', position: 'absolute', left: 0 }} />
            <View style={{ marginStart: 4 }}>
              <WavingFlag width={110} t={t} />
            </View>
          </View>
        </View>
        <View style={{ opacity: textIn, transform: [{ translateY: (1 - textIn) * 14 }], gap: 8, alignItems: 'center', maxWidth: 420 }}>
          <Text variant="overline" color={colors.sunGold} align="center">{tr('salute.heading')}</Text>
          <Text variant="h1" color={colors.white} align="center">{tr('salute.line1')}</Text>
          <Text variant="h2" color="#E7EDE3" align="center">{tr('salute.line2')}</Text>
        </View>
        <View style={{ position: 'absolute', bottom: 0, left: 0, height: 5, width: `${Math.min(100, (t / TOTAL) * 100)}%`, backgroundColor: colors.sunGold2 }} />
      </LinearGradient>
    </Pressable>
  );
}
