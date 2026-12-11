import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LANGUAGES, type LanguageCode } from '@khs/i18n';
import { useLang } from '@/lib/i18n';
import { colors, Flag, Icon, PressableScale, Text, transition, useLayout } from '@/ui';

/** First open: choose a language. Each option is written in its own language. */
export default function Welcome() {
  const { setLang } = useLang();
  const { wide } = useLayout();
  const insets = useSafeAreaInsets();
  const choose = async (code: LanguageCode) => {
    await setLang(code);
    router.replace('/sign-in');
  };
  const arabic = { fontFamily: 'NotoSansArabic_700Bold', writingDirection: 'rtl' } as const;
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
            <Text variant="h3" color="rgba(255,255,255,0.88)" align="center" style={arabic}>بەخێربێیت بۆ KHS · مرحباً بك في KHS</Text>
            <Text color="rgba(255,255,255,0.7)" align="center" style={{ marginTop: 4 }}>Choose your language · <Text color="rgba(255,255,255,0.7)" style={{ fontFamily: 'NotoSansArabic_400Regular' }}>زمانەکەت هەڵبژێرە · اختر لغتك</Text></Text>
          </View>
          <View style={{ gap: 12 }}>
            {LANGUAGES.map((l) => (
              <PressableScale key={l.code} onPress={() => void choose(l.code)} accessibilityRole="button" accessibilityLabel={l.native} lift
                hoverStyle={{ backgroundColor: 'rgba(255,255,255,0.16)', borderColor: 'rgba(110,231,183,0.6)' }}
                style={[{ flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 76, paddingHorizontal: 18, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.09)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', backdropFilter: 'blur(12px)' } as object, transition]}>
                <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }}>
                  <Text variant="bodyStrong" color={colors.primaryDeeper} align="center" style={l.dir === 'rtl' ? { fontFamily: 'NotoSansArabic_700Bold' } : undefined}>{l.badge}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text variant="title" color={colors.white} style={l.dir === 'rtl' ? { fontFamily: 'NotoSansArabic_700Bold', textAlign: 'left' } : { fontFamily: 'PlusJakartaSans_700Bold' }}>{l.native}</Text>
                  <Text variant="small" color="rgba(255,255,255,0.65)" style={{ fontFamily: 'Inter_400Regular', textAlign: 'left' }}>{l.english}</Text>
                </View>
                <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="forward" color={colors.white} size={17} strokeWidth={2.4} />
                </View>
              </PressableScale>
            ))}
          </View>
        </View>
      </ScrollView>
    </LinearGradient>
  );
}
