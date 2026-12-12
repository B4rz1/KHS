import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useLang, useT } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { api } from '@/lib/api';
import { BarList, Button, Card, ColumnChart, colors, ErrorView, LinkList, Loading, Meter, PressableScale, Screen, SectionTitle, Stat, StatGrid, Text, useLayout } from '@/ui';
import { BrandBar } from '@/features/Shell';
import { StaffHero } from '@/features/StaffHero';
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
  const trends = useQuery({ queryKey: ['ministry', 'trends', gov], queryFn: () => api<Record<'diseases' | 'emergency' | 'admissions' | 'prescriptions', { weekStart: string; count: number }[]>>(`/ministry/trends${gov ? `?governorate=${encodeURIComponent(gov)}` : ''}`) });
  const vax = useQuery({ queryKey: ['ministry', 'vaccination', gov], queryFn: () => api<{ children: number; upToDate: number; due: number; overdue: number; missed: { vaccine: string; name: string; children: number }[] }>(`/ministry/vaccination${gov ? `?governorate=${encodeURIComponent(gov)}` : ''}`) });
  const { date } = useLang();
  const wk = (x: string) => date(`${x}T00:00:00.000Z`);
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
  const n = (x: number) => d(x.toLocaleString('en'));
  return (
    <View style={{ flex: 1, backgroundColor: colors.bgMid }}>
      {!wide ? <BrandBar subtitle={t('ministry.appName')} /> : null}
      <Screen topInset={wide} maxWidth={1240} refreshing={q.isRefetching} onRefresh={() => { void q.refetch(); void trends.refetch(); void vax.refetch(); }}>
        <StaffHero eyebrow={t('ministry.appName')} person={t('ministry.krg')} title={gov ? t('ministry.govTitle', { g: tc(gov) }) : t('ministry.nationalTitle')}
          stats={[
            { key: 'fac', label: t('ministry.allFacilities'), value: o?.facilities.total, icon: 'building', onPress: () => router.push('/ministry/facilities') },
            { key: 'occ', label: t('ministry.bedOccupancy'), value: o?.beds.occupancy, display: o ? `${d(String(o.beds.occupancy))}%` : undefined, icon: 'bed', alert: (o?.beds.occupancy ?? 0) >= 85 },
            { key: 'ed', label: t('ministry.edWaiting'), value: o?.emergency.waiting, icon: 'ambulance', alert: true },
            { key: 'dis', label: t('ministry.notifications30'), value: o ? o.diseases.reduce((a, x) => a + x.count, 0) : undefined, icon: 'activity', alert: true, onPress: () => router.push('/ministry/surveillance') },
          ]} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {[null, ...GOVERNORATES].map((g) => {
            const on = g === gov;
            return (
              <PressableScale key={g ?? 'all'} onPress={() => setGov(g)} accessibilityRole="tab" accessibilityState={{ selected: on }}
                style={{ minHeight: 40, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 20, borderWidth: 1, borderColor: on ? colors.primary : colors.border, backgroundColor: on ? colors.primary : colors.white }}>
                <Text variant="smallStrong" color={on ? colors.white : colors.text}>{g ? tc(g) : t('ministry.allRegion')}</Text>
              </PressableScale>
            );
          })}
        </ScrollView>
        {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
        {o ? (
          <>
            <SectionTitle>{t('ministry.capacity')}</SectionTitle>
            <StatGrid>
              <Stat icon="building" label={t('ministry.allFacilities')} value={n(o.facilities.total)} hint={t('ministry.capacityHospitals', { n: n(o.facilities.publicHospitals + o.facilities.privateHospitals) })} onPress={() => router.push('/ministry/facilities')} />
              <Stat icon="bed" label={t('ministry.licensedBeds')} value={n(o.beds.licensed)} hint={t('ministry.liveBeds', { n: n(o.beds.total) })} />
              <Stat icon="pill" label={t('portal.pharmacies')} value={n(o.facilities.pharmacies)} hint={t('ministry.publicCount', { n: n(o.facilities.publicPharmacies) })} />
              <Stat icon="users" label={t('ministry.patientsInKhs')} value={n(o.patients)} />
            </StatGrid>
            <SectionTitle>{t('ministry.pressureNow')}</SectionTitle>
            <StatGrid>
              <Stat icon="bed" label={t('ministry.bedOccupancy')} value={`${d(String(o.beds.occupancy))}%`} hint={t('ministry.bedsLine', { occ: n(o.beds.occupied), total: n(o.beds.total) })} tone={o.beds.occupancy >= 90 ? 'bad' : o.beds.occupancy >= 75 ? 'warn' : 'good'} />
              <Stat icon="ambulance" label={t('ministry.edWaiting')} value={n(o.emergency.waiting)} hint={t('ministry.edTreating', { n: n(o.emergency.inTreatment) })} tone={o.emergency.waiting > 20 ? 'bad' : 'default'} />
              <Stat icon="users" label={t('ministry.inpatients')} value={n(o.admitted)} />
              <Stat icon="activity" label={t('ministry.notifications30')} value={n(o.diseases.reduce((a, x) => a + x.count, 0))} tone={o.diseases.length ? 'warn' : 'good'} onPress={() => router.push('/ministry/surveillance')} />
            </StatGrid>
            <SectionTitle>{t('ministry.waitingFor')}</SectionTitle>
            <StatGrid>
              <Stat icon="send" label={t('ministry.referralsOpen')} value={n(o.waiting.referrals)} />
              <Stat icon="flask" label={t('ministry.labPending')} value={n(o.waiting.lab)} />
              <Stat icon="xray" label={t('ministry.imagingPending')} value={n(o.waiting.imaging)} />
              <Stat icon="pill" label={t('ministry.rx30')} value={n(o.prescriptions.issued30)} hint={t('ministry.rxCollected', { n: n(o.prescriptions.collected30) })} />
            </StatGrid>
            <View style={{ flexDirection: desktop ? 'row' : 'column', gap: 16 }}>
              <Card style={{ flex: 1, gap: 8 }}>
                <Text variant="h3">{t('dash.edWeekly')}</Text>
                <Text variant="small" color={colors.muted}>{t('dash.last12Weeks')}</Text>
                {trends.data ? <ColumnChart data={trends.data.emergency.map((x) => ({ label: x.weekStart, value: x.count }))} color={colors.link} digits={d} xLabel={wk} /> : <Loading />}
              </Card>
              <Card style={{ flex: 1, gap: 8 }}>
                <Text variant="h3">{t('dash.diseasesWeekly')}</Text>
                <Text variant="small" color={colors.muted}>{t('dash.last12Weeks')}</Text>
                {trends.data ? <ColumnChart data={trends.data.diseases.map((x) => ({ label: x.weekStart, value: x.count }))} color="#B35C00" digits={d} xLabel={wk} /> : <Loading />}
              </Card>
            </View>
            {vax.data ? (
              <>
                <SectionTitle>{t('dash.vaxCoverage')}</SectionTitle>
                <View style={{ flexDirection: desktop ? 'row' : 'column', gap: 16 }}>
                  <Card style={{ flex: 1, gap: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                      <Text variant="display">{d(String(pct(vax.data.upToDate, vax.data.children)))}%</Text>
                      <Text color={colors.muted}>{t('dash.vaxUpToDate', { n: n(vax.data.upToDate), total: n(vax.data.children) })}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden', gap: 2, backgroundColor: colors.white }} accessibilityLabel={t('dash.vaxSplit', { a: n(vax.data.upToDate), b: n(vax.data.due), c: n(vax.data.overdue) })}>
                      {vax.data.upToDate ? <View style={{ flex: vax.data.upToDate, backgroundColor: colors.primary }} /> : null}
                      {vax.data.due ? <View style={{ flex: vax.data.due, backgroundColor: '#ED8B00' }} /> : null}
                      {vax.data.overdue ? <View style={{ flex: vax.data.overdue, backgroundColor: colors.emergency }} /> : null}
                    </View>
                    <View style={{ flexDirection: 'row', gap: 16, flexWrap: 'wrap' }}>
                      {([['vax.upToDate', vax.data.upToDate, colors.primary], ['vax.statusDUE', vax.data.due, '#ED8B00'], ['vax.statusOVERDUE', vax.data.overdue, colors.emergency]] as const).map(([k, v, c]) => (
                        <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c }} />
                          <Text variant="small">{t(k)} <Text variant="smallStrong">{n(v)}</Text></Text>
                        </View>
                      ))}
                    </View>
                    <Text variant="caption" color={colors.muted}>{t('dash.vaxNote')}</Text>
                  </Card>
                  <Card style={{ flex: 1, gap: 12 }}>
                    <Text variant="h3">{t('dash.vaxMissed')}</Text>
                    {vax.data.missed.length ? <BarList rows={vax.data.missed.slice(0, 6).map((m) => ({ key: m.vaccine, label: tc(m.name), value: m.children }))} color={colors.emergency} digits={d} /> : <Text color={colors.muted}>{t('dash.vaxNoneMissed')}</Text>}
                  </Card>
                </View>
              </>
            ) : null}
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
                  <BarList rows={o.diseases.slice(0, 6).map((x) => ({ key: x.disease, label: tc(x.disease), value: x.count }))} color={colors.link} digits={d} />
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
                        {[t('ministry.governorate'), t('ministry.hospitals'), t('ministry.allFacilities'), t('ministry.licensedBeds'), t('ministry.liveBedsShort'), t('ministry.inpatients'), t('ministry.edWaiting'), t('ministry.notifications30')].map((h, i) => (
                          <Text key={h} variant="smallStrong" style={{ width: i ? 120 : 160, padding: 12 }}>{h}</Text>
                        ))}
                      </View>
                      {o.byGovernorate.map((g) => (
                        <PressableScale key={g.governorate} onPress={() => setGov(g.governorate)} accessibilityRole="button" style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border }}>
                          <Text variant="bodyStrong" color={colors.link} style={{ width: 160, padding: 12 }}>{tc(g.governorate)}</Text>
                          {[g.hospitals, g.facilities, g.licensedBeds, g.beds, g.admitted, g.edWaiting, g.notifications].map((v, i) => <Text key={i} style={{ width: 120, padding: 12 }}>{n(v)}</Text>)}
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
                { key: 'a', icon: 'lock', title: t('access.auditTitle'), onPress: () => router.push('/ministry/access') },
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
