import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LANGUAGES, type LanguageCode } from '@khs/i18n';
import { useLang } from '@/lib/i18n';
import { colors, Flag, Icon, PressableScale, rtlFont, Text, transition, useLayout } from '@/ui';
import { loadScriptFonts } from '@/lib/fonts';

/** First open: choose a language. Each option is written in its own language. */
export default function Welcome() {
  const { setLang } = useLang();
  const { wide } = useLayout();
  const insets = useSafeAreaInsets();
  const choose = async (code: LanguageCode) => {
    await setLang(code);
    router.replace('/sign-in');
  };
  const kurdish = { fontFamily: rtlFont('ckb', 700), writingDirection: 'rtl' } as const;
  const arabic = { fontFamily: rtlFont('ar', 700), writingDirection: 'rtl' } as const;
  // Both right-to-left fonts are needed here: each language is written in its own font.
  const [fonts, setFonts] = useState(false);
  useEffect(() => { void Promise.all([loadScriptFonts('ckb'), loadScriptFonts('ar')]).then(() => setFonts(true)); }, []);
  if (!fonts) return <LinearGradient colors={[colors.ink, colors.headerMid, '#0E7490']} style={{ flex: 1 }} />;
  return (
    <LinearGradient colors={[colors.ink, colors.headerMid, '#0E7490']} locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }}>
      <View pointerEvents="none" style={{ position: 'absolute', width: 640, height: 640, borderRadius: 320, backgroundColor: 'rgba(16,185,129,0.2)', top: -260, right: -200 }} />
      <View pointerEvents="none" style={{ position: 'absolute', width: 460, height: 460, borderRadius: 230, backgroundColor: 'rgba(14,165,233,0.16)', bottom: -200, left: -160 }} />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20, paddingTop: insets.top + 32, paddingBottom: insets.bottom + 32 }}>
        <View style={{ width: '100%', maxWidth: 520, alignSelf: 'center', gap: 28 }}>
          <View style={{ alignItems: 'center', gap: 14 }}>
            <View style={{ width: 96, height: 96, borderRadius: 30, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', boxShadow: '0 20px 50px rgba(0,0,0,0.3)' } as object}>
              <Flag width={60} />
            </View>
            <Text variant="overline" color={colors.accentSoft} align="center" style={{ letterSpacing: 3 }}>KHS · Kurdistan Health System</Text>
            <Text variant="display" color={colors.white} align="center" accessibilityRole="header" style={wide ? { fontSize: 44, lineHeight: 52 } : undefined}>Welcome to KHS</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 18 }}>
              <Text variant="h3" color="rgba(255,255,255,0.9)" align="center" style={kurdish}>بەخێربێیت بۆ KHS</Text>
              <Text variant="h3" color="rgba(255,255,255,0.9)" align="center" style={arabic}>مرحباً بك في KHS</Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 10, marginTop: 4 }}>
              <Text color="rgba(255,255,255,0.7)" align="center" style={{ fontFamily: 'Inter_400Regular' }}>Choose your language</Text>
              <Text color="rgba(255,255,255,0.4)">·</Text>
              <Text color="rgba(255,255,255,0.7)" align="center" style={{ fontFamily: rtlFont('ckb'), writingDirection: 'rtl' }}>زمانەکەت هەڵبژێرە</Text>
              <Text color="rgba(255,255,255,0.4)">·</Text>
              <Text color="rgba(255,255,255,0.7)" align="center" style={{ fontFamily: rtlFont('ar'), writingDirection: 'rtl' }}>اختر لغتك</Text>
            </View>
          </View>
          <View style={{ gap: 12 }}>
            {LANGUAGES.map((l) => (
              <PressableScale key={l.code} onPress={() => void choose(l.code)} accessibilityRole="button" accessibilityLabel={l.native} lift
                hoverStyle={{ backgroundColor: 'rgba(255,255,255,0.16)', borderColor: 'rgba(110,231,183,0.6)' }}
                style={[{ direction: l.dir, flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 76, paddingHorizontal: 18, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.09)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', backdropFilter: 'blur(12px)' } as object, transition]}>
                <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }}>
                  <Text variant="bodyStrong" color={colors.primaryDeeper} align="center" style={l.dir === 'rtl' ? { fontFamily: rtlFont(l.code, 700) } : undefined}>{l.badge}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="title" color={colors.white} style={l.dir === 'rtl' ? { fontFamily: rtlFont(l.code, 700), textAlign: 'right', writingDirection: 'rtl', fontSize: 19, lineHeight: 28 } : { fontFamily: 'PlusJakartaSans_700Bold', textAlign: 'left', writingDirection: 'ltr' }}>{l.native}</Text>
                  <Text variant="small" color="rgba(255,255,255,0.65)" style={{ fontFamily: 'Inter_400Regular', textAlign: l.dir === 'rtl' ? 'right' : 'left', writingDirection: 'ltr' }}>{l.english}</Text>
                </View>
                <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' }}>
                  <View style={l.dir === 'rtl' ? { transform: [{ scaleX: -1 }] } : undefined}><Icon name="forward" color={colors.white} size={17} strokeWidth={2.4} /></View>
                </View>
              </PressableScale>
            ))}
          </View>
        </View>
      </ScrollView>
    </LinearGradient>
  );
}
