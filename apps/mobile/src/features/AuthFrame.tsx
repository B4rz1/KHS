import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@/lib/i18n';
import { LanguageSwitch } from './LanguageSwitch';
import { BrandLogo, Card, colors, Icon, Notice, PressableScale, Text, useLayout, type IconName } from '@/ui';
import { BrandLockup } from './Shell';
import { InstallHint } from './InstallHint';

/** Soft glowing circles behind the brand panel. */
function Glow() {
  return (
    <>
      <View pointerEvents="none" style={{ position: 'absolute', width: 520, height: 520, borderRadius: 260, backgroundColor: 'rgba(22,146,79,0.30)', top: -200, end: -220 }} />
      <View pointerEvents="none" style={{ position: 'absolute', width: 380, height: 380, borderRadius: 190, backgroundColor: 'rgba(253,185,19,0.10)', bottom: -160, start: -120 }} />
    </>
  );
}

function FlagStrip() {
  return (
    <View style={{ height: 4, width: 96, flexDirection: 'row', borderRadius: 2, overflow: 'hidden' }} accessibilityElementsHidden>
      <View style={{ flex: 1, backgroundColor: colors.flagRed }} />
      <View style={{ flex: 1, backgroundColor: colors.flagWhite }} />
      <View style={{ flex: 1, backgroundColor: colors.flagGreen }} />
    </View>
  );
}

/** Sign-in and registration frame: a dark brand panel beside the form on iPad and PC; a brand header above the form on phones. */
export function AuthFrame({ title, subtitle, children, clinician }: { title: string; subtitle: string; children: ReactNode; clinician?: boolean }) {
  const t = useT();
  const { wide, desktop } = useLayout();
  const insets = useSafeAreaInsets();
  const features: [IconName, string][] = clinician
    ? [['users', t('auth.featClinPatients')], ['stethoscope', t('auth.featClinOrders')], ['bed', t('auth.featClinHospital')], ['lock', t('auth.featSecure')]]
    : [['record', t('auth.featRecord')], ['calendar', t('auth.featBook')], ['pill', t('auth.featRx')], ['shield', t('auth.featSecure')]];

  const form = (
    <View style={{ width: '100%', maxWidth: 480, alignSelf: 'center', gap: 18 }}>
      <View style={{ alignSelf: 'flex-end' }}><LanguageSwitch /></View>
      {wide ? (
        <View style={{ gap: 8 }}>
          <Text variant="display" accessibilityRole="header">{title}</Text>
          <Text color={colors.muted} style={{ fontSize: 17, lineHeight: 26 }}>{subtitle}</Text>
        </View>
      ) : null}
      <Card level={wide ? 2 : 3} style={{ gap: 18, padding: wide ? 28 : 22 }}>{children}</Card>
      {clinician ? null : <InstallHint />}
      <Notice tone="warn">{t('common.demo')}</Notice>
      {/* Emergency help is always one tap away, even before signing in. */}
      <PressableScale onPress={() => void Linking.openURL('tel:122')} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'center', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 12, backgroundColor: colors.badBg }}>
        <Icon name="phone" size={16} color={colors.emergencyDark} />
        <Text variant="smallStrong" color={colors.emergencyDark}>{t('portal.emergencyShort')}</Text>
      </PressableScale>
    </View>
  );

  if (!wide) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bgMid }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 32 + insets.bottom }}>
          <LinearGradient colors={[colors.ink, colors.headerMid, colors.primary]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={{ paddingTop: insets.top + 20, paddingHorizontal: 22, paddingBottom: 64, gap: 18, overflow: 'hidden' }}>
            <Glow />
            <BrandLockup subtitle={clinician ? t('clinician.appName') : t('brand.system')} height={42} />
            <View style={{ gap: 6 }}>
              <Text variant="h1" color={colors.white} accessibilityRole="header">{title}</Text>
              <Text color="rgba(255,255,255,.82)">{subtitle}</Text>
            </View>
          </LinearGradient>
          <View style={{ marginTop: -44, paddingHorizontal: 16 }}>{form}</View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.bgMid }}>
      <LinearGradient colors={[colors.ink, colors.headerMid, colors.primary]} locations={[0, 0.6, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={{ width: desktop ? '42%' : '40%', maxWidth: 600, padding: desktop ? 56 : 36, paddingTop: insets.top + (desktop ? 48 : 32), justifyContent: 'space-between', overflow: 'hidden' }}>
        <Glow />
        {/* The full logo is only used at 240px wide or more (logo pack rule). */}
        <BrandLogo tone="dark" height={desktop ? 112 : 100} label={t('brand.khs') + ' – ' + t('brand.system')} />
        <View style={{ gap: 22, marginVertical: 32 }}>
          <FlagStrip />
          <Text variant="display" color={colors.white} style={desktop ? { fontSize: 46, lineHeight: 54 } : undefined}>{clinician ? t('clinician.appName') : t('brand.slogan')}</Text>
          <Text color="rgba(255,255,255,.8)" style={{ fontSize: 17, lineHeight: 27, maxWidth: 460 }}>{t(clinician ? 'auth.panelClinician' : 'auth.panelPatient')}</Text>
          <View style={{ gap: 12, marginTop: 8 }}>
            {features.map(([icon, label]) => (
              <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={icon} color={colors.accentSoft} size={20} />
                </View>
                <Text variant="bodyStrong" color={colors.white} style={{ flex: 1 }}>{label}</Text>
              </View>
            ))}
          </View>
        </View>
        <Text variant="caption" color="rgba(255,255,255,.55)">{t('brand.system')} · {t('brand.slogan')}</Text>
      </LinearGradient>
      <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: desktop ? 56 : 32, paddingTop: insets.top + 32 }}>
        {form}
      </ScrollView>
    </View>
  );
}
