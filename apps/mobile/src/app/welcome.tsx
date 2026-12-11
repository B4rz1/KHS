import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LANGUAGES, type LanguageCode } from '@khs/i18n';
import { useLang, useT } from '@/lib/i18n';
import { Button, Card, colors, Doctor, FadeUp, Icon, PressableScale, shadow, Stripe, Text } from '@/ui';

const HELLO_MS = 4000;
const SLIDE_MS = 6000;
const SLIDES = [
  { key: 1, icon: 'calendar' as const, tint: colors.primaryTint, color: colors.primary },
  { key: 2, icon: 'record' as const, tint: colors.infoBg, color: colors.infoFg },
  { key: 3, icon: 'medkit' as const, tint: colors.badBg, color: colors.emergency },
];

/** First open: the doctor says hello, then choose a language, then a short slideshow. No skip on hello or language. */
export default function Welcome() {
  const [phase, setPhase] = useState<'hello' | 'lang' | 'slides'>('hello');
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (phase !== 'hello') return;
    const id = setTimeout(() => setPhase('lang'), HELLO_MS);
    return () => clearTimeout(id);
  }, [phase]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgMid, paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <Stripe />
      <View style={{ flex: 1, maxWidth: 520, width: '100%', alignSelf: 'center' }}>
        {phase === 'hello' && <Hello />}
        {phase === 'lang' && <ChooseLanguage onDone={() => setPhase('slides')} />}
        {phase === 'slides' && <Slides />}
      </View>
    </View>
  );
}

function Hello() {
  const rise = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.timing(rise, { toValue: 1, duration: 800, useNativeDriver: true }),
      Animated.spring(pop, { toValue: 1, useNativeDriver: true, bounciness: 12 }),
    ]).start();
  }, [rise, pop]);
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 22 }}>
      <Text variant="h2" color="#0A4D2B" style={{ position: 'absolute', top: 18, left: 22, letterSpacing: 2 }}>KHS</Text>
      <View style={{ width: 320, height: 362 }}>
        <Animated.View style={{ opacity: rise, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }] }}>
          <Doctor size={320} mode="wave" />
        </Animated.View>
        <Animated.View
          style={[
            { position: 'absolute', right: -4, top: 6, backgroundColor: colors.white, borderRadius: 20, borderBottomLeftRadius: 6, paddingVertical: 12, paddingHorizontal: 16, transform: [{ scale: pop }] },
            shadow(2),
          ]}
        >
          <Text variant="h2" color={colors.primary} style={{ fontFamily: 'NotoSansArabic_700Bold', textAlign: 'right', writingDirection: 'rtl' }}>سڵاو!</Text>
          <Text variant="h2" style={{ fontFamily: 'PlusJakartaSans_800ExtraBold' }}>Hello!</Text>
        </Animated.View>
      </View>
      <FadeUp index={20}>
        <Text variant="h1" align="center" style={{ fontFamily: 'PlusJakartaSans_800ExtraBold' }}>Welcome to KHS</Text>
        <Text align="center" color={colors.muted2} style={{ marginTop: 8 }}>Kurdistan Health System</Text>
      </FadeUp>
    </View>
  );
}

function ChooseLanguage({ onDone }: { onDone: () => void }) {
  const { setLang } = useLang();
  const pick = async (code: LanguageCode) => {
    await setLang(code);
    onDone();
  };
  return (
    <FadeUp style={{ flex: 1, padding: 22, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, overflow: 'hidden', backgroundColor: colors.primaryTint }}>
          <Doctor size={64} mode="still" crop="face" sun={false} />
        </View>
        <View style={{ flex: 1 }}>
          {/* Shown in all four languages: nothing is chosen yet. */}
          <Text variant="h2" style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', textAlign: 'left' }}>Choose your language</Text>
          <Text variant="small" color={colors.muted} style={{ fontFamily: 'Inter_500Medium', textAlign: 'left' }}>Zimanê xwe hilbijêre</Text>
          <Text variant="small" color={colors.muted} style={{ fontFamily: 'NotoSansArabic_500Medium', textAlign: 'left', writingDirection: 'rtl' }}>زمانەکەت هەڵبژێرە · اختر لغتك</Text>
        </View>
      </View>
      {LANGUAGES.map((l, i) => {
        const tint = [colors.infoBg, colors.primaryTint, colors.goldBg, colors.badBg][i]!;
        const fg = [colors.infoFg, colors.primary, colors.goldFg, colors.badFg][i]!;
        const arabicScript = l.dir === 'rtl';
        return (
          <FadeUp key={l.code} index={i + 1}>
            <PressableScale onPress={() => void pick(l.code)} accessibilityRole="button" accessibilityLabel={`${l.native}, ${l.english}`}>
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 }}>
                <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}>
                  <Text variant="bodyStrong" color={fg} style={{ fontFamily: arabicScript ? 'NotoSansArabic_700Bold' : 'Inter_700Bold', textAlign: 'center' }}>{l.badge}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="title" style={{ fontFamily: arabicScript ? 'NotoSansArabic_700Bold' : 'Inter_600SemiBold', textAlign: 'left', fontSize: 18 }}>{l.native}</Text>
                  <Text variant="small" color={colors.muted} style={{ fontFamily: 'Inter_400Regular', textAlign: 'left' }}>{l.english}</Text>
                </View>
                <Icon name="forward" color="#8A948F" size={18} />
              </Card>
            </PressableScale>
          </FadeUp>
        );
      })}
    </FadeUp>
  );
}

function Slides() {
  const t = useT();
  const [i, setI] = useState(0);
  const auto = useRef(true);
  useEffect(() => {
    if (!auto.current || i >= SLIDES.length - 1) return;
    const id = setTimeout(() => setI((n) => Math.min(n + 1, SLIDES.length - 1)), SLIDE_MS);
    return () => clearTimeout(id);
  }, [i]);
  const s = SLIDES[i]!;
  const jump = (n: number) => {
    auto.current = false;
    setI(n);
  };
  return (
    <View style={{ flex: 1, padding: 22 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 }}>
        <Text variant="h2" color="#0A4D2B" style={{ letterSpacing: 2 }}>KHS</Text>
        <Pressable onPress={() => router.replace('/sign-in')} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text variant="bodyStrong" color={colors.primary}>{t('welcome.skip')}</Text>
        </Pressable>
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          <Doctor size={220} mode="explain" />
          <FadeUp key={s.key} style={{ width: 84, height: 84, borderRadius: 26, backgroundColor: s.tint, alignItems: 'center', justifyContent: 'center', marginBottom: 90, marginStart: -30 }}>
            <Icon name={s.icon} size={42} color={s.color} strokeWidth={1.8} />
          </FadeUp>
        </View>
        <FadeUp key={`t${s.key}`} style={{ gap: 8 }}>
          <Text variant="h1" align="center">{t(`welcome.slide${s.key}Title`)}</Text>
          <Text align="center" color={colors.muted2}>{t(`welcome.slide${s.key}Body`)}</Text>
        </FadeUp>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
          {SLIDES.map((x, n) => (
            <Pressable key={x.key} onPress={() => jump(n)} accessibilityRole="button" accessibilityLabel={`${n + 1}`} hitSlop={10}>
              <View style={{ width: n === i ? 26 : 9, height: 9, borderRadius: 5, backgroundColor: n === i ? colors.primary : '#C9D3CD' }} />
            </Pressable>
          ))}
        </View>
      </View>
      <View style={{ gap: 10 }}>
        <Button title={t('welcome.start')} onPress={() => router.replace('/sign-in')} full />
        <Button title={t('welcome.doctor')} kind="secondary" onPress={() => router.replace('/clinician-sign-in')} full />
      </View>
    </View>
  );
}
