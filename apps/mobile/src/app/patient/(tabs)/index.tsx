import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { tileGradients } from '@khs/shared';
import { useLang, useT } from '@/lib/i18n';
import { useAppointments, useProfile } from '@/lib/queries';
import { useSession } from '@/lib/session';
import { Button, Card, colors, ErrorView, FadeUp, Flag, Icon, PressableScale, Screen, SectionTitle, shadow, Sun, Text, useTicker, type IconName } from '@/ui';
import { AccountMenu } from '@/features/AccountMenu';
import { PrivacySheet } from '@/features/PrivacySheet';
import { personName } from '@/features/names';
import { AppointmentWhen } from '@/features/appointment';

function greetingKey(): string {
  const h = (new Date().getUTCHours() + 3) % 24;
  return h < 12 ? 'home.morning' : h < 17 ? 'home.afternoon' : 'home.evening';
}

export default function Home() {
  const t = useT();
  const { lang, tc, d } = useLang();
  const { actingFor, setActingFor } = useSession();
  const profile = useProfile();
  const appts = useAppointments();
  const [menu, setMenu] = useState(false);
  const p = profile.data;
  const name = personName(p, lang, tc);
  const next = appts.data?.next;

  if (profile.isError) return <Screen><ErrorView onRetry={() => void profile.refetch()} /></Screen>;

  return (
    <Screen stripe={false} padded={false} refreshing={profile.isRefetching} onRefresh={() => { void profile.refetch(); void appts.refetch(); }}>
      {/* One gradient header box: logo and flag, avatar, greeting, name, blood group, allergy, KHS ID. No date. */}
      <LinearGradient colors={[colors.headerFrom, colors.headerMid, colors.headerTo]} locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 30, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', end: -70, top: -50 }} accessibilityElementsHidden>
          <Sun size={260} color="#FFFFFF" opacity={0.09} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Flag width={36} label={t('brand.flagLabel')} />
            <View>
              <Text variant="h3" color={colors.white} style={{ letterSpacing: 1.5 }}>KHS</Text>
              <Text variant="caption" color="rgba(255,255,255,.85)" style={{ fontSize: 11 }}>{t('brand.system')}</Text>
            </View>
          </View>
          <Pressable onPress={() => setMenu(true)} accessibilityRole="button" accessibilityLabel={t('menu.open')} accessibilityState={{ expanded: menu }}
            style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,.14)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,.4)', alignItems: 'center', justifyContent: 'center' }}>
            <Text variant="smallStrong" color={colors.white} align="center">{p?.initials ?? ''}</Text>
          </Pressable>
        </View>
        <Text color="rgba(255,255,255,.9)" style={{ marginTop: 22 }}>{t(greetingKey())}</Text>
        <Text variant="display" color={colors.white} style={{ marginTop: 6 }}>{name}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 18 }}>
          {p?.bloodType ? <HeaderChip icon="heart" text={p.bloodType} label={tc('BLOOD')} /> : null}
          {p?.mainAllergy ? <HeaderChip icon="alert" text={tc(p.mainAllergy)} label={t('home.allergy')} /> : null}
          {p ? <HeaderChip icon="card" text={p.khsId} label="KHS ID" /> : null}
        </View>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 6 }} accessibilityElementsHidden>
          <View style={{ flex: 1, backgroundColor: colors.flagRed }} />
          <View style={{ flex: 1, backgroundColor: colors.flagWhite }} />
          <View style={{ flex: 1, backgroundColor: colors.flagGreen }} />
        </View>
      </LinearGradient>

      <View style={{ padding: 20, gap: 16 }}>
        {actingFor && p ? (
          <FadeUp>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: colors.goldBg }}>
              <Icon name="family" color="#5A3D00" size={20} />
              <Text variant="smallStrong" color="#5A3D00" style={{ flex: 1 }}>{t('home.managing', { name })}</Text>
              <Button title={t('home.switchBack')} kind="secondary" small onPress={() => setActingFor(null)} />
            </View>
          </FadeUp>
        ) : null}

        <FadeUp index={1}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <PressableScale onPress={() => router.push('/patient/sos')} accessibilityRole="button" accessibilityLabel={`SOS. ${t('home.sosTitle')}`} style={{ flex: 1 }}>
              <LinearGradient colors={[colors.emergency, colors.emergencyLight]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ minHeight: 72, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14 }, shadow(2)]}>
                <SosDot />
                <View style={{ flex: 1 }}>
                  <Text variant="bodyStrong" color={colors.white} style={{ fontSize: 16 }}>{t('home.sosTitle')}</Text>
                  <Text variant="caption" color="rgba(255,255,255,.92)">{t('home.sosSub')}</Text>
                </View>
              </LinearGradient>
            </PressableScale>
            <PressableScale onPress={() => router.push('/patient/emergency-card')} accessibilityRole="button" style={{ width: 96 }}>
              <View style={{ flex: 1, minHeight: 72, borderRadius: 18, borderWidth: 1.5, borderColor: colors.emergencyBorder, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 6 }}>
                <Icon name="medkit" color={colors.emergency} size={24} strokeWidth={2.2} />
                <Text variant="caption" weight={700} color={colors.emergency} align="center">{t('home.emergencyCard')}</Text>
              </View>
            </PressableScale>
          </View>
        </FadeUp>

        <FadeUp index={2}>
          {next ? (
            <Card level={2} style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text variant="overline" color={colors.primary}>{t('home.nextAppointment')}</Text>
                <View style={{ paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, backgroundColor: next.facility.sector === 'PUBLIC' ? colors.okBg : colors.neutralBg }}>
                  <Text variant="caption" weight={600} color={next.facility.sector === 'PUBLIC' ? colors.okFg : colors.neutralFg}>{t(next.facility.sector === 'PUBLIC' ? 'common.public' : 'common.private')}</Text>
                </View>
              </View>
              <AppointmentWhen a={next} big />
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                <Button title={t('home.manage')} small onPress={() => router.navigate('/patient/appointments')} />
                <Button title={t('home.directions')} small kind="secondary" />
              </View>
            </Card>
          ) : appts.isSuccess ? (
            <Card level={2} style={{ gap: 10 }}>
              <Text variant="bodyStrong">{t('home.noAppointments')}</Text>
              <Button title={t('home.bookNow')} onPress={() => router.push('/patient/book')} small />
            </Card>
          ) : null}
        </FadeUp>

        <FadeUp index={3}><SectionTitle>{t('home.yourHealth')}</SectionTitle></FadeUp>
        <FadeUp index={4}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <Tile icon="pill" label={t('home.tilePrescriptions')} g={tileGradients.prescriptions} onPress={() => router.navigate('/patient/prescriptions')} />
            <Tile icon="calendar" label={t('home.tileAppointments')} g={tileGradients.appointments} onPress={() => router.navigate('/patient/appointments')} />
            <Tile icon="flask" label={t('home.tileResults')} g={tileGradients.results} onPress={() => router.push('/patient/record/labs')} />
            <Tile icon="syringe" label={t('home.tileVaccinations')} g={tileGradients.vaccinations} onPress={() => router.push('/patient/record/vax')} />
            <Tile icon="heart" label={t('home.tileConditions')} g={tileGradients.conditions} onPress={() => router.push('/patient/record/pmh')} />
            <Tile icon="doc" label={t('home.tileDocuments')} g={tileGradients.documents} onPress={() => router.push('/patient/record/docs')} />
          </View>
        </FadeUp>

        <FadeUp index={5}><SectionTitle>{t('home.quickActions')}</SectionTitle></FadeUp>
        <FadeUp index={6}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            <Quick icon="calendar" label={t('home.quickBook')} onPress={() => router.push('/patient/book')} />
            <Quick icon="pill" label={t('home.quickRenew')} onPress={() => router.navigate('/patient/prescriptions')} />
            <Quick icon="flask" label={t('home.quickLabs')} onPress={() => router.push('/patient/record/labs')} />
            <Quick icon="record" label={t('home.quickRecord')} onPress={() => router.navigate('/patient/record')} />
          </View>
        </FadeUp>
        <Text variant="caption" color={colors.muted} align="center">{d(t('common.demo'))}</Text>
      </View>
      <AccountMenu open={menu} onClose={() => setMenu(false)} />
      <PrivacySheet />
    </Screen>
  );
}

function HeaderChip({ icon, text, label }: { icon: IconName; text: string; label: string }) {
  return (
    <View accessibilityLabel={`${label}: ${text}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 7, paddingHorizontal: 13, borderRadius: 20, backgroundColor: 'rgba(255,255,255,.2)' }}>
      <Icon name={icon} color={icon === 'alert' ? '#FFC94D' : colors.white} size={15} />
      <Text variant="smallStrong" color={colors.white}>{text}</Text>
    </View>
  );
}

function SosDot() {
  const t = useTicker(true, 20);
  const pulse = (t % 1500) / 1500;
  return (
    <View style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: 46 + pulse * 18, height: 46 + pulse * 18, borderRadius: 40, backgroundColor: `rgba(255,255,255,${0.45 * (1 - pulse)})` }} />
      <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }}>
        <Text variant="smallStrong" weight={800} color={colors.emergency} align="center" style={{ fontFamily: 'Inter_700Bold', letterSpacing: 0.5 }}>SOS</Text>
      </View>
    </View>
  );
}

function Tile({ icon, label, g, onPress }: { icon: IconName; label: string; g: readonly [string, string]; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ width: '30%', flexGrow: 1 }}>
      <View style={[{ minHeight: 104, padding: 12, paddingTop: 14, borderRadius: 18, borderWidth: 1, borderColor: colors.border2, backgroundColor: colors.white, alignItems: 'center', gap: 10 }, shadow(1)]}>
        <LinearGradient colors={[g[0], g[1]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }, { boxShadow: `0 6px 14px ${g[1]}40` } as object]}>
          <Icon name={icon} color={colors.white} size={22} />
        </LinearGradient>
        <Text variant="smallStrong" align="center">{label}</Text>
      </View>
    </PressableScale>
  );
}

function Quick({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} accessibilityRole="button" style={{ width: '47%', flexGrow: 1 }}>
      <LinearGradient colors={['#FFFFFF', '#FFFFFF', '#EAF5EE']} locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 0.4, y: 1 }} style={[{ minHeight: 112, padding: 16, borderRadius: 18, borderWidth: 1, borderColor: '#E1EAE5', gap: 12 }, shadow(1)]}>
        <View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: colors.primaryTint2, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={icon} color={colors.primary} />
        </View>
        <Text variant="bodyStrong">{label}</Text>
      </LinearGradient>
    </PressableScale>
  );
}

