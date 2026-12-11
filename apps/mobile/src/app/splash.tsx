import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLang, useT } from '@/lib/i18n';
import { useProfile } from '@/lib/queries';
import { colors, Stripe, Sun, Text, useTicker } from '@/ui';
import { Citadel, Mountains } from '@/features/scenes';

const TOTAL = 10_500;

function fade(t: number, inAt: number, outAt: number, edge = 600) {
  if (t < inAt || t > outAt + edge) return 0;
  if (t < inAt + edge) return (t - inAt) / edge;
  if (t > outAt) return 1 - (t - outAt) / edge;
  return 1;
}

/** About 10 seconds of Kurdistan after sign-in: flag and sun, mountains at sunrise, Erbil Citadel. Tap to skip. */
export default function Splash() {
  const t = useTicker(true, 30);
  const tr = useT();
  const { tc } = useLang();
  const { width } = useWindowDimensions();
  const w = Math.min(width, 520);
  const profile = useProfile();
  const done = useRef(false);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    const p = profile.data;
    if (p && p.occupation === 'Peshmerga' && p.peshmergaGreetingOn) router.replace('/salute');
    else router.replace('/patient');
  };
  useEffect(() => {
    if (t >= TOTAL) finish();
  });

  const firstName = tc(profile.data?.fullName ?? '').split(' ')[0] ?? '';
  const s1 = fade(t, 0, 3200);
  const s2 = fade(t, 3400, 6600);
  const s3 = fade(t, 6800, TOTAL);
  const stripe = Math.min(1, t / 900);
  const sunGrow = Math.min(1, Math.max(0, (t - 400) / 1200));
  const spin = (t / 1000) * 30;

  return (
    <Pressable style={{ flex: 1 }} onPress={finish} accessibilityRole="button" accessibilityLabel={tr('splash.tapToSkip')}>
      <LinearGradient colors={['#0E3B2A', '#145C45', '#1E4E7A']} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {/* Scene 1: flag stripes, the sun, KHS */}
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', opacity: s1 }}>
          <View style={{ position: 'absolute', top: '30%', left: 0, right: 0, height: 120, transform: [{ scaleX: stripe }] }}>
            <View style={{ flex: 1, backgroundColor: colors.flagRed }} />
            <View style={{ flex: 1, backgroundColor: colors.flagWhite }} />
            <View style={{ flex: 1, backgroundColor: colors.flagGreen }} />
          </View>
          <View style={{ transform: [{ scale: sunGrow }, { rotate: `${spin}deg` }] }}>
            <Sun size={150} />
          </View>
          <Text variant="display" color={colors.white} align="center" style={{ fontSize: 46, lineHeight: 54, letterSpacing: 6, marginTop: 40, opacity: sunGrow }}>KHS</Text>
          <Text color="#DDEBE3" align="center" style={{ opacity: sunGrow }}>{tr('brand.system')}</Text>
        </View>
        {/* Scene 2: mountains at sunrise */}
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'flex-end', opacity: s2 }}>
          <View style={{ position: 'absolute', top: '22%', alignItems: 'center', gap: 8, paddingHorizontal: 24 }}>
            <Text variant="h1" color={colors.white} align="center">{tr('splash.welcomeBack', { name: firstName })}</Text>
            <Text color="#DDEBE3" align="center">{tr('splash.mountains')}</Text>
          </View>
          <View style={{ position: 'absolute', bottom: w * 0.32, transform: [{ translateY: (1 - Math.min(1, Math.max(0, (t - 3400) / 2400))) * 120 }] }}>
            <Sun size={110} />
          </View>
          <Mountains width={w} rise={Math.min(1, Math.max(0, (t - 3400) / 1400))} />
        </View>
        {/* Scene 3: Erbil Citadel */}
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'flex-end', opacity: s3 }}>
          <View style={{ position: 'absolute', top: '22%', alignItems: 'center', gap: 8, paddingHorizontal: 24 }}>
            <Text variant="h1" color={colors.white} align="center">{tr('brand.slogan')}</Text>
            <Text color="#DDEBE3" align="center">{tr('splash.citadel')}</Text>
          </View>
          <Citadel width={w} t={t} />
        </View>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0 }}><Stripe /></View>
        <View style={{ position: 'absolute', bottom: 0, left: 0, height: 5, width: `${Math.min(100, (t / TOTAL) * 100)}%`, backgroundColor: colors.sunGold2 }} />
        <Text variant="caption" color="#BFD3C8" style={{ position: 'absolute', bottom: 18 }} align="center">{tr('splash.tapToSkip')}</Text>
      </LinearGradient>
    </Pressable>
  );
}
