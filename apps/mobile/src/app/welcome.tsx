import { router } from 'expo-router';
import { View } from 'react-native';
import { LANGUAGES, type LanguageCode } from '@khs/i18n';
import { useLang } from '@/lib/i18n';
import { Card, colors, Flag, Icon, PressableScale, Screen, Text, useLayout } from '@/ui';
import { BrandBar } from '@/features/Shell';

/** First open: choose a language. Each option is written in its own language. */
export default function Welcome() {
  const { setLang } = useLang();
  const { wide } = useLayout();
  const choose = async (code: LanguageCode) => {
    await setLang(code);
    router.replace('/sign-in');
  };
  return (
    <View style={{ flex: 1, backgroundColor: colors.bgMid }}>
      <BrandBar />
      <Screen maxWidth={640} contentStyle={{ paddingTop: wide ? 64 : 28 }}>
        <View style={{ alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <Flag width={72} />
          <Text variant="h1" align="center" accessibilityRole="header">Welcome to KHS</Text>
          <Text variant="h2" align="center" style={{ fontFamily: 'NotoSansArabic_700Bold', writingDirection: 'rtl' }}>بەخێربێیت بۆ KHS · مرحباً بك في KHS</Text>
          <Text color={colors.muted} align="center" style={{ marginTop: 6 }}>Choose your language</Text>
          <Text color={colors.muted} align="center" style={{ fontFamily: 'NotoSansArabic_400Regular', writingDirection: 'rtl' }}>زمانەکەت هەڵبژێرە · اختر لغتك</Text>
        </View>
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          {LANGUAGES.map((l, i) => (
            <PressableScale key={l.code} onPress={() => void choose(l.code)} accessibilityRole="button" accessibilityLabel={l.native}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 72, paddingHorizontal: 20, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }}>
                <Text variant="bodyStrong" color={colors.primaryDeeper} align="center" style={l.dir === 'rtl' ? { fontFamily: 'NotoSansArabic_700Bold' } : undefined}>{l.badge}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="title" style={l.dir === 'rtl' ? { fontFamily: 'NotoSansArabic_600SemiBold', textAlign: 'left' } : undefined}>{l.native}</Text>
                <Text variant="small" color={colors.muted} style={{ fontFamily: 'Inter_400Regular', textAlign: 'left' }}>{l.english}</Text>
              </View>
              <Icon name="forward" color={colors.link} size={20} />
            </PressableScale>
          ))}
        </Card>
      </Screen>
    </View>
  );
}
