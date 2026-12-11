import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useLang, useT } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { Button, Card, colors, ErrorView, LinkList, Loading, Meter, PressableScale, Screen, SectionTitle, Stat, StatGrid, Text, useLayout } from '@/ui';
import { BrandBar } from '@/features/Shell';
import { GOVERNORATES, overviewQuery } from '@/features/ministry';

/** National overview: capacity, pressure, waiting, medicines and disease surveillance, by governorate. */
export default function MinistryHome() {
  const t = useT();
  const { tc, d } = useLang();
  const { wide, desktop } = useLayout();
  const { signOut } = useSession();
  const [gov, setGov] = useState<string | null>(null);
  const q = useQuery(overviewQuery(gov));
  const o = q.data;
  const n = (x: number) => d(x.toLocaleString('en'));
  return (
    <View style={{ flex: 1, backgroundColor: colors.bgMid }}>
      {!wide ? <BrandBar subtitle={t('ministry.appName')} /> : null}
      <Screen maxWidth={1240} refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
        <View style={{ gap: 4 }}>
          <Text color={colors.muted}>{t('ministry.krg')}</Text>
          <Text variant={wide ? 'display' : 'h1'} accessibilityRole="header">{gov ? t('ministry.govTitle', { g: tc(gov) }) : t('ministry.nationalTitle')}</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {[null, ...GOVERNORATES].map((g) => {
            const on = g === gov;
            return (
              <PressableScale key={g ?? 'all'} onPress={() => setGov(g)} accessibilityRole="tab" accessibilityState={{ selected: on }}
                style={{ minHeight: 40, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 20, borderWidth: 2, borderColor: on ? colors.primary : colors.border, backgroundColor: on ? colors.primary : colors.white }}>
                <Text variant="smallStrong" color={on ? colors.white : colors.text}>{g ? tc(g) : t('ministry.allRegion')}</Text>
              </PressableScale>
            );
          })}
        </ScrollView>
        {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
        {o ? (
          <>
            <SectionTitle>{t('ministry.pressureNow')}</SectionTitle>
            <StatGrid>
              <Stat label={t('ministry.bedOccupancy')} value={`${d(String(o.beds.occupancy))}%`} hint={t('ministry.bedsLine', { occ: n(o.beds.occupied), total: n(o.beds.total) })} tone={o.beds.occupancy >= 90 ? 'bad' : o.beds.occupancy >= 75 ? 'warn' : 'good'} />
              <Stat label={t('ministry.edWaiting')} value={n(o.emergency.waiting)} hint={t('ministry.edTreating', { n: n(o.emergency.inTreatment) })} tone={o.emergency.waiting > 20 ? 'bad' : 'default'} />
              <Stat label={t('ministry.inpatients')} value={n(o.admitted)} />
              <Stat label={t('ministry.notifications30')} value={n(o.diseases.reduce((a, x) => a + x.count, 0))} tone={o.diseases.length ? 'warn' : 'good'} onPress={() => router.push('/ministry/surveillance')} />
            </StatGrid>
            <SectionTitle>{t('ministry.waitingFor')}</SectionTitle>
            <StatGrid>
              <Stat label={t('ministry.referralsOpen')} value={n(o.waiting.referrals)} />
              <Stat label={t('ministry.labPending')} value={n(o.waiting.lab)} />
              <Stat label={t('ministry.imagingPending')} value={n(o.waiting.imaging)} />
              <Stat label={t('ministry.rx30')} value={n(o.prescriptions.issued30)} hint={t('ministry.rxCollected', { n: n(o.prescriptions.collected30) })} />
            </StatGrid>
            <View style={{ flexDirection: desktop ? 'row' : 'column', gap: 16, alignItems: 'flex-start' }}>
              <View style={{ flex: 1, gap: 12, alignSelf: 'stretch' }}>
                <SectionTitle>{t('ministry.facilities')}</SectionTitle>
                <Card style={{ gap: 10 }}>
                  {[
                    [t('ministry.publicHospitals'), o.facilities.publicHospitals], [t('ministry.privateHospitals'), o.facilities.privateHospitals], [t('ministry.healthCentres'), o.facilities.healthCentres],
                    [t('ministry.clinics'), o.facilities.clinics], [t('ministry.pharmaciesGovPriv', { g: n(o.facilities.publicPharmacies) }), o.facilities.pharmacies], [t('ministry.labs'), o.facilities.labs], [t('ministry.imagingCentres'), o.facilities.imaging],
                  ].map(([label, v]) => (
                    <View key={String(label)} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                      <Text>{label}</Text><Text variant="bodyStrong">{n(Number(v))}</Text>
                    </View>
                  ))}
                  <Text variant="small" color={colors.muted}>{t('ministry.patientsRegistered', { n: n(o.patients) })}</Text>
                </Card>
              </View>
              <View style={{ flex: 1, gap: 12, alignSelf: 'stretch' }}>
                <SectionTitle>{t('ministry.medicineSafety')}</SectionTitle>
                <Card style={{ gap: 10 }}>
                  <Text>{t('ministry.medRegistered', { n: n(o.medicines.registered) })}</Text>
                  <Text color={o.medicines.recalled + o.medicines.recalledBatches ? colors.emergency : colors.text}>{t('ministry.medRecalled', { n: n(o.medicines.recalled), b: n(o.medicines.recalledBatches) })}</Text>
                  <Text>{t('ministry.medSuspended', { n: n(o.medicines.suspended) })}</Text>
                  <Text>{t('ministry.stockLow', { n: n(o.stock.low), e: n(o.stock.expiring) })}</Text>
                  <Button title={t('ministry.openRegister')} kind="secondary" small onPress={() => router.push('/ministry/medicines')} />
                </Card>
                <SectionTitle>{t('ministry.topDiseases')}</SectionTitle>
                <Card style={{ gap: 10 }}>
                  {o.diseases.length === 0 ? <Text color={colors.muted}>{t('ministry.noReports')}</Text> : null}
                  {o.diseases.slice(0, 6).map((x) => (
                    <View key={x.disease} style={{ gap: 4 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text>{tc(x.disease)}</Text><Text variant="bodyStrong">{n(x.count)}</Text></View>
                      <Meter value={x.count} max={Math.max(...o.diseases.map((y) => y.count))} color={colors.link} />
                    </View>
                  ))}
                </Card>
              </View>
            </View>
            {!gov ? (
              <>
                <SectionTitle>{t('ministry.byGovernorate')}</SectionTitle>
                <Card style={{ padding: 0, overflow: 'hidden' }}>
                  <ScrollView horizontal>
                    <View style={{ minWidth: '100%' }}>
                      <View style={{ flexDirection: 'row', backgroundColor: colors.bgMid, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                        {[t('ministry.governorate'), t('ministry.hospitals'), t('ministry.allFacilities'), t('ministry.beds'), t('ministry.inpatients'), t('ministry.edWaiting'), t('ministry.notifications30')].map((h, i) => (
                          <Text key={h} variant="smallStrong" style={{ width: i ? 120 : 160, padding: 12 }}>{h}</Text>
                        ))}
                      </View>
                      {o.byGovernorate.map((g) => (
                        <PressableScale key={g.governorate} onPress={() => setGov(g.governorate)} accessibilityRole="button" style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border }}>
                          <Text variant="bodyStrong" color={colors.link} style={{ width: 160, padding: 12 }}>{tc(g.governorate)}</Text>
                          {[g.hospitals, g.facilities, g.beds, g.admitted, g.edWaiting, g.notifications].map((v, i) => <Text key={i} style={{ width: 120, padding: 12 }}>{n(v)}</Text>)}
                        </PressableScale>
                      ))}
                    </View>
                  </ScrollView>
                </Card>
              </>
            ) : null}
            {!wide ? (
              <LinkList rows={[
                { key: 'f', icon: 'building', title: t('ministry.facilities'), onPress: () => router.push('/ministry/facilities') },
                { key: 's', icon: 'users', title: t('ministry.staff'), onPress: () => router.push('/ministry/staff') },
                { key: 'm', icon: 'pill', title: t('ministry.medicines'), onPress: () => router.push('/ministry/medicines') },
                { key: 'v', icon: 'activity', title: t('ministry.surveillance'), onPress: () => router.push('/ministry/surveillance') },
              ]} />
            ) : null}
            <Text variant="caption" color={colors.muted}>{t('ministry.liveNote')}</Text>
          </>
        ) : null}
        {!wide ? <Button title={t('menu.signOut')} kind="ghost" onPress={() => void signOut().then(() => router.replace('/clinician-sign-in'))} /> : null}
      </Screen>
    </View>
  );
}
