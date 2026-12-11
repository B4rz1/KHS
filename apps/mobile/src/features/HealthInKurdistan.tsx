import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, TextInput, View } from 'react-native';
import { useLang, useT } from '@/lib/i18n';
import { colors, Screen, inputFont, Icon, IconTile, PressableScale, shadow, surface, Text, transition, useLayout, type Hue, type IconName } from '@/ui';
import { useAreaBase } from '@/features/DirectoryCards';
import { statsQuery } from '@/features/directory';


/** Inside the account the screen already sets the width: sections just stack. */
function Container({ children, style }: { children: React.ReactNode; style?: object }) {
  return <View style={[{ width: '100%' }, style]}>{children}</View>;
}

function SectionHead({ overline, title, text }: { overline?: string; title: string; text?: string }) {
  const { wide } = useLayout();
  return (
    <View style={{ gap: 6, maxWidth: 760 }}>
      {overline ? <Text variant="overline" color={colors.primary}>{overline}</Text> : null}
      <Text variant={wide ? 'h1' : 'h2'} accessibilityRole="header" style={wide ? { fontSize: 28, lineHeight: 36 } : undefined}>{title}</Text>
      {text ? <Text color={colors.muted} style={{ fontSize: wide ? 16 : 15, lineHeight: wide ? 25 : 23 }}>{text}</Text> : null}
    </View>
  );
}

/** Search box: hospitals, clinics, pharmacies or towns. Opens Find care with the words typed. */
function HeroSearch() {
  const t = useT();
  const { rtl, lang } = useLang();
  const { wide } = useLayout();
  const base = useAreaBase();
  const [q, setQ] = useState('');
  const go = () => router.push(`${base}/find${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}` as never);
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: 18, padding: 6, gap: 6 }, shadow(3, '2,20,15')]}>
      <View style={{ paddingHorizontal: 10 }}><Icon name="search" size={22} color={colors.muted} /></View>
      <TextInput value={q} onChangeText={setQ} onSubmitEditing={go} returnKeyType="search" placeholder={t('portal.searchPlaceholder')} placeholderTextColor="#8391A3"
        accessibilityLabel={t('portal.searchLabel')}
        style={{ flex: 1, minWidth: 0, minHeight: 52, fontSize: wide ? 17 : 16, color: colors.text, fontFamily: inputFont(lang), textAlign: rtl ? 'right' : 'left', writingDirection: rtl ? 'rtl' : 'ltr', outlineWidth: 0 } as object} />
      <PressableScale onPress={go} accessibilityRole="button" hoverStyle={{ backgroundColor: colors.primaryDark }}
        style={[{ height: 52, paddingHorizontal: wide ? 26 : 16, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }, transition]}>
        {wide ? <Text variant="bodyStrong" color={colors.white}>{t('portal.searchButton')}</Text> : <Icon name="forward" size={20} color={colors.white} />}
      </PressableScale>
    </View>
  );
}

function QuickChip({ icon, label, href }: { icon: IconName; label: string; href: string }) {
  const base = useAreaBase();
  return (
    <PressableScale onPress={() => router.push(`${base}${href}` as never)} accessibilityRole="link" hoverStyle={{ backgroundColor: 'rgba(255,255,255,0.18)' }}
      style={[{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' }, transition]}>
      <Icon name={icon} size={16} color={colors.accentSoft} />
      <Text variant="smallStrong" color={colors.white}>{label}</Text>
    </PressableScale>
  );
}

function Hero() {
  const t = useT();
  const { wide, desktop } = useLayout();
  return (
    <LinearGradient colors={[colors.ink, colors.headerMid, colors.primary]} locations={[0, 0.6, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ overflow: 'hidden', borderRadius: wide ? 28 : 22 }}>
      <View pointerEvents="none" style={{ position: 'absolute', width: 720, height: 720, borderRadius: 360, backgroundColor: 'rgba(15,123,66,0.16)', top: -320, end: -240 }} />
      <View pointerEvents="none" style={{ position: 'absolute', width: 420, height: 420, borderRadius: 210, backgroundColor: 'rgba(14,165,233,0.14)', bottom: -220, start: -120 }} />
      <Container style={{ padding: wide ? 40 : 22, gap: wide ? 24 : 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingHorizontal: 12, height: 30, borderRadius: 15, backgroundColor: 'rgba(110,231,183,0.14)', borderWidth: 1, borderColor: 'rgba(110,231,183,0.3)' }}>
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.accent }} />
          <Text variant="caption" weight={700} color={colors.accentSoft}>{t('portal.heroTag')}</Text>
        </View>
        <View style={{ gap: 14, maxWidth: 820 }}>
          <Text variant="display" color={colors.white} accessibilityRole="header" style={desktop ? { fontSize: 40, lineHeight: 50 } : wide ? { fontSize: 34, lineHeight: 44 } : { fontSize: 26, lineHeight: 36 }}>{t('portal.heroTitle')}</Text>
          <Text color="rgba(255,255,255,0.82)" style={{ fontSize: wide ? 19 : 16, lineHeight: wide ? 30 : 25, maxWidth: 680 }}>{t('portal.heroText')}</Text>
        </View>
        <View style={{ maxWidth: 760, gap: 14 }}>
          <HeroSearch />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <QuickChip icon="building" label={t('ministry.hospitals')} href="/find?kind=HOSPITAL" />
            <QuickChip icon="pill" label={t('portal.pharmacies')} href="/find?kind=PHARMACY" />
            <QuickChip icon="stethoscope" label={t('portal.healthCentres')} href="/find?kind=HEALTH_CENTRE" />
            <QuickChip icon="flask" label={t('portal.labs')} href="/find?kind=LAB" />
            <QuickChip icon="ambulance" label={t('portal.emergencyDepts')} href="/find?service=EMERGENCY" />
          </View>
        </View>
      </Container>
    </LinearGradient>
  );
}

/** Key figures from the national facility register. */
function Figures() {
  const t = useT();
  const { d } = useLang();
  const { wide, desktop } = useLayout();
  const s = useQuery(statsQuery).data;
  const n = (x?: number) => (x === undefined ? '—' : d(x.toLocaleString('en')));
  const items: [IconName, string, string][] = [
    ['building', n(s?.hospitals), t('portal.figHospitals')],
    ['stethoscope', n(s && s.healthCentres + s.clinics), t('portal.figCentres')],
    ['pill', n(s?.pharmacies), t('portal.figPharmacies')],
    ['bed', n(s?.beds), t('portal.figBeds')],
    ['flask', n(s && s.labs + s.imaging), t('portal.figDiagnostics')],
    ['pin', d('6'), t('portal.figGovernorates')],
  ];
  return (
    <Container>
      <View style={[surface(3), { flexDirection: 'row', flexWrap: 'wrap', padding: wide ? 8 : 4 }]}>
        {items.map(([icon, value, label], i) => (
          <View key={label} style={{ width: desktop ? `${100 / 6}%` : wide ? '33.333%' : '50%', padding: wide ? 18 : 14, gap: 8, borderStartWidth: desktop && i ? 1 : 0, borderColor: colors.border } as object}>
            <IconTile name={icon} size={36} soft />
            <Text variant="h1" style={{ fontSize: wide ? 30 : 24, lineHeight: wide ? 38 : 30 }}>{value}</Text>
            <Text variant="small" color={colors.muted}>{label}</Text>
          </View>
        ))}
      </View>
      <Text variant="caption" color={colors.muted} style={{ marginTop: 10 }}>{t('portal.figNote')}</Text>
    </Container>
  );
}

function ServiceCard({ icon, title, text, onPress }: { icon: IconName; title: string; text: string; onPress: () => void }) {
  const t = useT();
  const { rtl } = useLang();
  return (
    <PressableScale onPress={onPress} accessibilityRole="link" lift hoverStyle={{ borderColor: colors.accentSoft }}
      style={[surface(1), { padding: 22, gap: 14, flex: 1, minHeight: 190 }, transition]}>
      <IconTile name={icon} size={48} />
      <View style={{ gap: 6, flex: 1 }}>
        <Text variant="h3">{title}</Text>
        <Text variant="small" color={colors.muted} style={{ lineHeight: 21 }}>{text}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Text variant="smallStrong" color={colors.primary}>{t('portal.open')}</Text>
        <View style={{ transform: [{ scaleX: rtl ? -1 : 1 }] }}><Icon name="forward" size={15} color={colors.primary} strokeWidth={2.6} /></View>
      </View>
    </PressableScale>
  );
}

/** Lays cards out in rows: 4 per row on PC, 2 on iPad, 1 on phones. */
function Grid({ children, cols }: { children: React.ReactNode[]; cols?: { desktop: number; tablet: number; phone: number } }) {
  const { size } = useLayout();
  const c = (cols ?? { desktop: 4, tablet: 2, phone: 1 })[size];
  const rows: React.ReactNode[][] = [];
  children.forEach((ch, i) => { if (i % c === 0) rows.push([]); rows[rows.length - 1].push(ch); });
  return (
    <View style={{ gap: 16 }}>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 16 }}>
          {r}
          {Array.from({ length: c - r.length }).map((_, j) => <View key={`f${j}`} style={{ flex: 1 }} />)}
        </View>
      ))}
    </View>
  );
}

function Services() {
  const t = useT();
  const go = (href: string) => () => router.push(href as never);
  const cards: [IconName, string, string, () => void][] = [
    ['search', t('portal.svcFind'), t('portal.svcFindText'), go('/patient/find')],
    ['calendar', t('portal.svcBook'), t('portal.svcBookText'), go('/patient/book')],
    ['record', t('portal.svcRecord'), t('portal.svcRecordText'), go('/patient/record')],
    ['pill', t('portal.svcRx'), t('portal.svcRxText'), go('/patient/prescriptions')],
    ['flask', t('portal.svcResults'), t('portal.svcResultsText'), go('/patient/care')],
    ['syringe', t('portal.svcVax'), t('portal.svcVaxText'), go('/patient/vaccinations')],
    ['family', t('portal.svcFamily'), t('portal.svcFamilyText'), go('/patient/profile')],
    ['card', t('portal.svcCard'), t('portal.svcCardText'), go('/patient/emergency-card')],
  ];
  return (
    <Container style={{ paddingTop: 12, gap: 20 }}>
      <SectionHead overline={t('portal.svcOverline')} title={t('portal.svcTitle')} text={t('portal.svcText')} />
      <Grid>{cards.map(([icon, title, text, onPress]) => <ServiceCard key={title} icon={icon} title={title} text={text} onPress={onPress} />)}</Grid>
    </Container>
  );
}

function EmergencyBand() {
  const t = useT();
  const base = useAreaBase();
  const { wide } = useLayout();
  return (
    <Container style={{ paddingTop: wide ? 16 : 8 }}>
      <LinearGradient colors={['#B91C1C', '#DC2626', '#EF4444']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={{ borderRadius: 24, padding: wide ? 32 : 22, flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'center' : 'stretch', gap: 20, overflow: 'hidden' }}>
        <View pointerEvents="none" style={{ position: 'absolute', width: 300, height: 300, borderRadius: 150, backgroundColor: 'rgba(255,255,255,0.08)', top: -140, end: -60 }} />
        <View style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="ambulance" size={32} color={colors.white} />
        </View>
        <View style={{ flex: wide ? 1 : undefined, gap: 6 }}>
          <Text variant="h2" color={colors.white}>{t('portal.emTitle')}</Text>
          <Text color="rgba(255,255,255,0.9)">{t('portal.emText')}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          <PressableScale onPress={() => void Linking.openURL('tel:122')} accessibilityRole="button" style={{ height: 52, paddingHorizontal: 22, borderRadius: 14, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="phone" size={18} color={colors.emergencyDark} strokeWidth={2.6} />
            <Text variant="bodyStrong" color={colors.emergencyDark}>{t('sos.call122')}</Text>
          </PressableScale>
          <PressableScale onPress={() => router.push(`${base}/find?service=EMERGENCY` as never)} accessibilityRole="link" style={{ height: 52, paddingHorizontal: 18, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)', flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="pin" size={18} color={colors.white} />
            <Text variant="bodyStrong" color={colors.white}>{t('portal.emFind')}</Text>
          </PressableScale>
        </View>
      </LinearGradient>
    </Container>
  );
}

function AudienceCard({ icon, hue, title, text }: { icon: IconName; hue: Hue; title: string; text: string }) {
  return (
    <View style={{ flex: 1, padding: 22, gap: 12, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' }}>
      <IconTile name={icon} hue={hue} size={44} />
      <Text variant="h3" color={colors.white}>{title}</Text>
      <Text variant="small" color="rgba(255,255,255,0.68)" style={{ lineHeight: 21 }}>{text}</Text>
    </View>
  );
}

/** Who uses KHS: one connected system for every part of the health service. */
function Audiences() {
  const t = useT();
  const { wide } = useLayout();
  const cards: [IconName, Hue, string, string][] = [
    ['building', 'emerald', t('portal.audHospitals'), t('portal.audHospitalsText')],
    ['stethoscope', 'teal', t('portal.audDoctors'), t('portal.audDoctorsText')],
    ['pill', 'violet', t('portal.audPharmacies'), t('portal.audPharmaciesText')],
    ['flask', 'amber', t('portal.audDiagnostics'), t('portal.audDiagnosticsText')],
    ['chart', 'blue', t('portal.audMinistry'), t('portal.audMinistryText')],
    ['users', 'rose', t('portal.audCitizens'), t('portal.audCitizensText')],
  ];
  return (
    <View style={{ backgroundColor: colors.ink, marginTop: wide ? 24 : 12, borderRadius: wide ? 28 : 22, overflow: 'hidden' }}>
      <Container style={{ padding: wide ? 40 : 22, gap: 24 }}>
        <View style={{ gap: 8, maxWidth: 760 }}>
          <Text variant="overline" color={colors.accentSoft}>{t('portal.audOverline')}</Text>
          <Text variant={wide ? 'h1' : 'h2'} color={colors.white} style={wide ? { fontSize: 32, lineHeight: 40 } : undefined}>{t('portal.audTitle')}</Text>
          <Text color="rgba(255,255,255,0.72)" style={{ fontSize: wide ? 17 : 16, lineHeight: wide ? 27 : 24 }}>{t('portal.audText')}</Text>
        </View>
        <Grid cols={{ desktop: 3, tablet: 2, phone: 1 }}>{cards.map(([icon, hue, title, text]) => <AudienceCard key={title} icon={icon} hue={hue} title={title} text={text} />)}</Grid>
      </Container>
    </View>
  );
}

/** Coverage by governorate, from the register. */
function Coverage() {
  const t = useT();
  const base = useAreaBase();
  const { tc, d, rtl } = useLang();
  const { wide } = useLayout();
  const s = useQuery(statsQuery).data;
  const max = Math.max(1, ...(s?.governorates.map((g) => g.facilities) ?? [1]));
  const n = (x: number) => d(x.toLocaleString('en'));
  return (
    <Container style={{ paddingTop: wide ? 24 : 12, gap: 20 }}>
      <SectionHead overline={t('portal.covOverline')} title={t('portal.covTitle')} text={t('portal.covText')} />
      <Grid cols={{ desktop: 3, tablet: 2, phone: 1 }}>
        {(s?.governorates ?? []).map((g) => (
          <PressableScale key={g.governorate} onPress={() => router.push(`${base}/find?governorate=${g.governorate}` as never)} accessibilityRole="link" lift
            style={[surface(1), { flex: 1, padding: 20, gap: 14 }, transition]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <IconTile name="pin" size={40} soft />
              <View style={{ flex: 1 }}>
                <Text variant="h3">{tc(g.governorate)}</Text>
                <Text variant="caption" color={colors.muted}>{t('portal.covFacilities', { n: n(g.facilities) })}</Text>
              </View>
              <View style={{ transform: [{ scaleX: rtl ? -1 : 1 }] }}><Icon name="forward" size={16} color={colors.muted} /></View>
            </View>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.bgMid, overflow: 'hidden' }}>
              <View style={{ width: `${Math.round((g.facilities / max) * 100)}%`, height: 6, borderRadius: 3, backgroundColor: colors.primary }} />
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {([[t('ministry.hospitals'), g.hospitals], [t('portal.pharmacies'), g.pharmacies], [t('ministry.beds'), g.beds]] as const).map(([label, v]) => (
                <View key={label} style={{ flex: 1, padding: 10, borderRadius: 12, backgroundColor: colors.bgMid, gap: 2 }}>
                  <Text variant="bodyStrong">{n(v)}</Text>
                  <Text variant="caption" color={colors.muted} numberOfLines={1}>{label}</Text>
                </View>
              ))}
            </View>
          </PressableScale>
        ))}
      </Grid>
    </Container>
  );
}

/** How KHS protects people's information. */
function Trust() {
  const t = useT();
  const { wide } = useLayout();
  const items: [IconName, string, string][] = [
    ['shield', t('portal.trust1'), t('portal.trust1Text')],
    ['lock', t('portal.trust2'), t('portal.trust2Text')],
    ['doc', t('portal.trust3'), t('portal.trust3Text')],
    ['globe', t('portal.trust4'), t('portal.trust4Text')],
  ];
  return (
    <Container style={{ paddingTop: wide ? 24 : 12, gap: 20 }}>
      <SectionHead overline={t('portal.trustOverline')} title={t('portal.trustTitle')} />
      <Grid cols={{ desktop: 4, tablet: 2, phone: 1 }}>
        {items.map(([icon, title, text]) => (
          <View key={title} style={{ flex: 1, gap: 10, paddingVertical: 4 }}>
            <IconTile name={icon} size={44} soft />
            <Text variant="title">{title}</Text>
            <Text variant="small" color={colors.muted} style={{ lineHeight: 21 }}>{text}</Text>
          </View>
        ))}
      </Grid>
    </Container>
  );
}

/**
 * Health in Kurdistan, inside the account: find care, the national figures, services,
 * emergency help, who uses KHS, coverage by governorate and how information is protected.
 * Patients also see their services; staff see the rest.
 */
export function HealthInKurdistan({ patient }: { patient: boolean }) {
  return (
    <Screen maxWidth={1240}>
      <Hero />
      <Figures />
      {patient ? <Services /> : null}
      <EmergencyBand />
      <Coverage />
      <Audiences />
      <Trust />
    </Screen>
  );
}
