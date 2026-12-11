import { LinearGradient } from 'expo-linear-gradient';
import { router, usePathname } from 'expo-router';
import type { ReactNode } from 'react';
import { Linking, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LANGUAGES } from '@khs/i18n';
import { useLang, useT } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { Button, colors, rtlFont, Flag, Icon, PressableScale, Text, transition, useLayout, type IconName } from '@/ui';

export const PAGE_MAX = 1200;

/** Centres content at the page width with the page's side padding. */
export function Container({ children, style }: { children: ReactNode; style?: object }) {
  const { wide } = useLayout();
  return <View style={[{ width: '100%', maxWidth: PAGE_MAX, alignSelf: 'center', paddingHorizontal: wide ? 32 : 16 }, style]}>{children}</View>;
}

/** The KHS mark for light backgrounds: the flag on a deep green tile. */
export function SolidMark({ size = 40 }: { size?: number }) {
  const t = useT();
  return (
    <LinearGradient colors={[colors.ink, colors.headerMid]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={{ width: size, height: size, borderRadius: size * 0.28, alignItems: 'center', justifyContent: 'center' }}>
      <Flag width={size * 0.62} label={t('brand.flagLabel')} />
    </LinearGradient>
  );
}

function LanguageSwitch({ dark }: { dark?: boolean }) {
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

function NavLink({ label, href, active }: { label: string; href: string; active: boolean }) {
  return (
    <PressableScale onPress={() => router.push(href as never)} accessibilityRole="link" hoverStyle={{ backgroundColor: colors.bgMid }}
      style={[{ height: 40, paddingHorizontal: 14, borderRadius: 10, justifyContent: 'center' }, transition]}>
      <Text variant="smallStrong" color={active ? colors.primary : colors.textSoft} style={{ fontSize: 15 }}>{label}</Text>
      {active ? <View style={{ position: 'absolute', bottom: 2, start: 14, end: 14, height: 2, borderRadius: 1, backgroundColor: colors.primary }} /> : null}
    </PressableScale>
  );
}

/** Thin top strip, as public-service sites carry: what this is, and the emergency number. */
function ServiceBanner() {
  const t = useT();
  const { wide } = useLayout();
  return (
    <View style={{ backgroundColor: colors.ink }}>
      <Container style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 36, paddingVertical: 6 }}>
        <View style={{ width: 18, height: 12, borderRadius: 2, overflow: 'hidden' }}><Flag width={18} /></View>
        <Text variant="caption" color="rgba(255,255,255,0.78)" style={{ flex: 1 }} numberOfLines={wide ? 1 : 2}>{t('portal.banner')}</Text>
        <PressableScale onPress={() => void Linking.openURL('tel:122')} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, height: 26, borderRadius: 13, backgroundColor: colors.emergency }}>
          <Icon name="phone" size={13} color={colors.white} strokeWidth={2.6} />
          <Text variant="caption" weight={700} color={colors.white}>{t('portal.emergencyShort')}</Text>
        </PressableScale>
      </Container>
    </View>
  );
}

function Header() {
  const t = useT();
  const { wide, desktop } = useLayout();
  const path = usePathname();
  const { status } = useSession();
  const signedIn = status === 'patient' || status === 'clinician';
  const go = () => router.push((signedIn ? '/' : '/sign-in') as never);
  return (
    <View style={{ backgroundColor: 'rgba(255,255,255,0.96)', borderBottomWidth: 1, borderBottomColor: colors.border, ...(Platform.OS === 'web' ? { position: 'sticky', top: 0, zIndex: 10, backdropFilter: 'blur(10px)' } : {}) } as object}>
      <Container style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: wide ? 72 : 60 }}>
        <PressableScale onPress={() => router.push('/portal')} accessibilityRole="link" accessibilityLabel={t('brand.system')} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <SolidMark size={wide ? 42 : 36} />
          <View>
            <Text variant="h3" color={colors.ink} style={{ letterSpacing: 1.5, lineHeight: 22 }}>{t('brand.khs')}</Text>
            {wide ? <Text variant="caption" color={colors.muted}>{t('brand.system')}</Text> : null}
          </View>
        </PressableScale>
        <View style={{ flex: 1 }} />
        {desktop ? (
          <View style={{ flexDirection: 'row', gap: 2 }}>
            <NavLink label={t('portal.navHome')} href="/portal" active={path === '/portal'} />
            <NavLink label={t('portal.navFind')} href="/find" active={path.startsWith('/find') || path.startsWith('/facility')} />
            <NavLink label={t('portal.navProfessionals')} href="/clinician-sign-in" active={false} />
          </View>
        ) : null}
        <LanguageSwitch />
        {wide ? <Button small style={{ alignSelf: 'center' }} title={signedIn ? t('portal.openAccount') : t('portal.signIn')} onPress={go} icon={<Icon name="user" size={16} color={colors.white} />} /> : (
          <PressableScale onPress={go} accessibilityRole="button" accessibilityLabel={t('portal.signIn')} style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="user" size={19} color={colors.white} />
          </PressableScale>
        )}
      </Container>
      {!desktop ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 2, paddingHorizontal: wide ? 24 : 6, paddingBottom: 6 }}>
          <NavLink label={t('portal.navHome')} href="/portal" active={path === '/portal'} />
          <NavLink label={t('portal.navFind')} href="/find" active={path.startsWith('/find') || path.startsWith('/facility')} />
          <NavLink label={t('portal.navProfessionals')} href="/clinician-sign-in" active={false} />
        </ScrollView>
      ) : null}
    </View>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, () => void][] }) {
  return (
    <View style={{ gap: 10, minWidth: 180, flex: 1 }}>
      <Text variant="smallStrong" color={colors.white}>{title}</Text>
      {links.map(([label, onPress]) => (
        <PressableScale key={label} onPress={onPress} accessibilityRole="link" style={{ alignSelf: 'flex-start' }}>
          <Text variant="small" color="rgba(255,255,255,0.68)">{label}</Text>
        </PressableScale>
      ))}
    </View>
  );
}

function Footer() {
  const t = useT();
  const { wide } = useLayout();
  const insets = useSafeAreaInsets();
  const go = (h: string) => () => router.push(h as never);
  return (
    <View style={{ backgroundColor: colors.ink, paddingTop: 48, paddingBottom: 28 + insets.bottom, marginTop: 24 }}>
      <Container style={{ gap: 32 }}>
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: 32, flexWrap: 'wrap' }}>
          <View style={{ gap: 12, flex: wide ? 1.4 : undefined, maxWidth: 380 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 40, height: 40, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }}><Flag width={24} /></View>
              <View>
                <Text variant="h3" color={colors.white} style={{ letterSpacing: 1.5 }}>{t('brand.khs')}</Text>
                <Text variant="caption" color="rgba(255,255,255,0.6)">{t('brand.system')}</Text>
              </View>
            </View>
            <Text variant="small" color="rgba(255,255,255,0.62)">{t('portal.footerAbout')}</Text>
          </View>
          <FooterCol title={t('portal.footerPublic')} links={[[t('portal.navFind'), go('/find')], [t('portal.findPharmacy'), go('/find?kind=PHARMACY')], [t('portal.findHospital'), go('/find?kind=HOSPITAL')], [t('portal.signInCitizen'), go('/sign-in')], [t('portal.register'), go('/register')]]} />
          <FooterCol title={t('portal.navProfessionals')} links={[[t('portal.audHospitals'), go('/clinician-sign-in')], [t('portal.audDoctors'), go('/clinician-sign-in')], [t('portal.audPharmacies'), go('/clinician-sign-in')], [t('portal.audDiagnostics'), go('/clinician-sign-in')], [t('portal.audMinistry'), go('/clinician-sign-in')]]} />
          <FooterCol title={t('portal.footerHelp')} links={[[t('portal.emergencyShort'), () => void Linking.openURL('tel:122')], [t('portal.footerLanguages'), go('/welcome')]]} />
        </View>
        <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.1)' }} />
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: 10, justifyContent: 'space-between' }}>
          <Text variant="caption" color="rgba(255,255,255,0.5)" style={{ flex: 1 }}>{t('portal.footerNotice')}</Text>
          <Text variant="caption" color="rgba(255,255,255,0.5)">{t('portal.footerCopy')}</Text>
        </View>
      </Container>
    </View>
  );
}

/** Frame for the public pages (no sign-in): service banner, header with navigation and language, and the footer. */
export function PublicFrame({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bgMid, paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" stickyHeaderIndices={Platform.OS === 'web' ? undefined : [1]}>
        <ServiceBanner />
        <Header />
        <View style={{ flex: 1 }}>{children}</View>
        <Footer />
      </ScrollView>
    </View>
  );
}

/** A section heading with an optional line under it. */
export function SectionHead({ overline, title, text, center }: { overline?: string; title: string; text?: string; center?: boolean }) {
  const { wide } = useLayout();
  return (
    <View style={{ gap: 8, maxWidth: 760, alignSelf: center ? 'center' : 'auto' }}>
      {overline ? <Text variant="overline" color={colors.primary} align={center ? 'center' : 'start'}>{overline}</Text> : null}
      <Text variant={wide ? 'h1' : 'h2'} accessibilityRole="header" align={center ? 'center' : 'start'} style={wide ? { fontSize: 32, lineHeight: 40 } : undefined}>{title}</Text>
      {text ? <Text color={colors.muted} align={center ? 'center' : 'start'} style={{ fontSize: wide ? 17 : 16, lineHeight: wide ? 27 : 24 }}>{text}</Text> : null}
    </View>
  );
}

export type { IconName };
