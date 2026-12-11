import { View } from 'react-native';
import { LANGUAGES } from '@khs/i18n';
import { useLang } from '@/lib/i18n';
import { colors, PressableScale, rtlFont, Text } from '@/ui';

/** English / Kurdish / Arabic switch, shown on the sign-in screens. Each name is written in its own script. */
export function LanguageSwitch({ dark }: { dark?: boolean }) {
  const { lang, setLang } = useLang();
  return (
    <View style={{ flexDirection: 'row', borderRadius: 10, padding: 3, gap: 2, backgroundColor: dark ? 'rgba(255,255,255,0.08)' : colors.bgMid, borderWidth: 1, borderColor: dark ? 'rgba(255,255,255,0.14)' : colors.border }}>
      {LANGUAGES.map((l) => {
        const on = l.code === lang;
        return (
          <PressableScale key={l.code} onPress={() => void setLang(l.code)} accessibilityRole="button" accessibilityLabel={l.native} accessibilityState={{ selected: on }}
            style={{ minWidth: 34, height: 30, paddingHorizontal: 8, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? (dark ? colors.white : colors.white) : 'transparent', ...(on && !dark ? { boxShadow: '0 1px 3px rgba(15,23,42,0.12)' } : {}) } as object}>
            <Text variant="smallStrong" color={on ? colors.primaryDeeper : dark ? 'rgba(255,255,255,0.8)' : colors.textSoft}
              style={l.dir === 'rtl' ? { fontFamily: rtlFont(l.code, 700), writingDirection: 'rtl' } : { fontFamily: 'Inter_600SemiBold' }}>
              {l.code === 'en' ? 'EN' : l.code === 'ckb' ? 'کوردی' : 'عربي'}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}
