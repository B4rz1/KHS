import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { View } from 'react-native';
import { api } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { Button, Card, colors, ErrorView, Icon, Loading, Notice, Screen, SectionTitle, Tag, Text, useLayout } from '@/ui';
import type { IconName } from '@/ui';
import { TRIAGE } from '@/features/hospital';

interface Care {
  referrals: { id: string; reference: string; specialty: string; to: string; toCity: string | null; by: string; urgency: string; status: string; response: string | null; createdAt: string; decidedAt: string | null; waitingDays: number }[];
  tests: { id: string; reference: string; tests: string[]; lab: string; by: string; priority: string; status: string; createdAt: string; resultedAt: string | null }[];
  scans: { id: string; reference: string; modality: string; bodyPart: string; centre: string; by: string; priority: string; status: string; scheduledAt: string | null; createdAt: string; reportedAt: string | null }[];
  prescriptions: { id: string; status: string; pharmacy: string | null; medicines: string[]; createdAt: string }[];
  stays: { id: string; reference: string; hospital: string; ward: string; bed: string | null; reason: string; status: string; admittedAt: string; dischargedAt: string | null }[];
  emergency: { id: string; hospital: string; arrivedAt: string; status: string; triage: number | null }[];
}

/**
 * "My care": one place for everything the patient is waiting for: referrals and how long they have waited,
 * tests, scans with their booked time, prescriptions, hospital stays and a current emergency visit.
 */
export default function MyCare() {
  const t = useT();
  const { tc, d, date, dateTime } = useLang();
  const { actingFor } = useSession();
  const { desktop } = useLayout();
  const q = useQuery({ queryKey: ['care', actingFor ?? 'self'], queryFn: () => api<Care>('/me/care') });
  const c = q.data;
  const waiting = c ? c.referrals.filter((r) => r.status === 'SENT').length + c.tests.filter((x) => x.status !== 'RESULTED' && x.status !== 'CANCELLED').length + c.scans.filter((x) => x.status !== 'REPORTED' && x.status !== 'CANCELLED').length : 0;

  const referrals = c ? (
    <Section icon="send" title={t('care.referrals')} empty={t('care.noReferrals')} n={c.referrals.length}>
      {c.referrals.map((r) => (
        <Item key={r.id} accent={r.status === 'SENT' ? '#ED8B00' : r.status === 'ACCEPTED' ? colors.primary : colors.muted}
          title={`${tc(r.specialty)} · ${tc(r.to)}`}
          tag={<Tag label={t(`orders.ref${r.status}`)} tone={r.status === 'ACCEPTED' ? 'OK' : r.status === 'DECLINED' ? 'BAD' : 'WARN'} />}
          lines={[
            `${t('care.referredBy')} ${tc(r.by)} · ${date(r.createdAt)}${r.urgency === 'URGENT' ? ` · ${t('orders.urgent')}` : ''}`,
            r.status === 'SENT' ? t('care.waitingDays', { n: d(String(r.waitingDays)) }) : r.decidedAt ? `${t('care.answered')} ${date(r.decidedAt)}` : '',
            r.response ? `“${tc(r.response)}”` : '',
          ]} />
      ))}
    </Section>
  ) : null;

  const tests = c ? (
    <Section icon="flask" title={t('care.tests')} empty={t('care.noTests')} n={c.tests.length}>
      {c.tests.map((o) => (
        <Item key={o.id} accent={o.status === 'RESULTED' ? colors.primary : '#ED8B00'}
          title={o.tests.map(tc).join(', ')}
          tag={<Tag label={t(`lab.status${o.status}`)} tone={o.status === 'RESULTED' ? 'OK' : 'WARN'} />}
          lines={[`${tc(o.lab)} · ${t('care.requestedBy')} ${tc(o.by)} · ${date(o.createdAt)}`, o.status === 'ORDERED' ? t('care.testsHint') : '']}
          action={o.status === 'RESULTED' ? <Button title={t('care.seeResults')} small kind="secondary" onPress={() => router.push('/patient/record/labs')} /> : undefined} />
      ))}
    </Section>
  ) : null;

  const scans = c ? (
    <Section icon="xray" title={t('care.scans')} empty={t('care.noScans')} n={c.scans.length}>
      {c.scans.map((o) => (
        <Item key={o.id} accent={o.status === 'REPORTED' ? colors.primary : o.status === 'SCHEDULED' ? colors.link : '#ED8B00'}
          title={`${t(`radiology.mod${o.modality}`)} · ${tc(o.bodyPart)}`}
          tag={<Tag label={t(`radiology.status${o.status}`)} tone={o.status === 'REPORTED' ? 'OK' : o.status === 'SCHEDULED' ? 'INFO' : 'WARN'} />}
          lines={[
            `${tc(o.centre)} · ${t('care.requestedBy')} ${tc(o.by)} · ${date(o.createdAt)}`,
            o.status === 'SCHEDULED' && o.scheduledAt ? `${t('care.bookedFor')} ${dateTime(o.scheduledAt)}` : o.status === 'ORDERED' ? t('care.scanHint') : '',
          ]}
          action={o.status === 'REPORTED' ? <Button title={t('care.seeReport')} small kind="secondary" onPress={() => router.push('/patient/record/img')} /> : undefined} />
      ))}
    </Section>
  ) : null;

  const rx = c ? (
    <Section icon="pill" title={t('care.prescriptions')} empty={t('care.noPrescriptions')} n={c.prescriptions.length}>
      {c.prescriptions.map((r) => (
        <Item key={r.id} accent={r.status === 'READY' ? colors.primary : '#ED8B00'}
          title={r.medicines.map(tc).join(', ')}
          tag={<Tag label={t(`orders.rx${r.status}`)} tone={r.status === 'READY' ? 'OK' : 'WARN'} />}
          lines={[`${r.pharmacy ? tc(r.pharmacy) : ''} · ${date(r.createdAt)}`]} />
      ))}
    </Section>
  ) : null;

  const stays = c ? (
    <Section icon="bed" title={t('care.stays')} empty={t('care.noStays')} n={c.stays.length}>
      {c.stays.map((a) => (
        <Item key={a.id} accent={a.status === 'ADMITTED' ? colors.link : colors.muted}
          title={`${tc(a.hospital)} · ${tc(a.ward)}${a.bed ? ` · ${t('hospital.bed')} ${d(a.bed)}` : ''}`}
          tag={<Tag label={t(a.status === 'ADMITTED' ? 'care.inHospital' : 'care.discharged')} tone={a.status === 'ADMITTED' ? 'INFO' : 'NEUTRAL'} />}
          lines={[tc(a.reason), `${t('care.admitted')} ${date(a.admittedAt)}${a.dischargedAt ? ` · ${t('care.dischargedOn')} ${date(a.dischargedAt)}` : ''}`]} />
      ))}
    </Section>
  ) : null;

  return (
    <Screen back title={t('care.title')} maxWidth={1120} refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      <Text color={colors.textSoft}>{t('care.intro')}</Text>
      {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
      {c?.emergency.map((v) => (
        <Card key={v.id} accent={v.triage ? TRIAGE[v.triage]?.bg ?? colors.emergency : colors.emergency} style={{ gap: 6 }}>
          <Text variant="h3">{t('care.inEmergency', { place: tc(v.hospital) })}</Text>
          <Text color={colors.textSoft}>{t('care.arrived')} {dateTime(v.arrivedAt)} · {v.status === 'WAITING' ? t('care.edWaiting') : t('care.edBeingSeen')}</Text>
        </Card>
      ))}
      {c ? <Notice tone={waiting ? 'info' : 'ok'}>{waiting ? t('care.summary', { n: d(String(waiting)) }) : t('care.allClear')}</Notice> : null}
      {c ? (desktop ? (
        <View style={{ flexDirection: 'row', gap: 24, alignItems: 'flex-start' }}>
          <View style={{ flex: 1, gap: 16 }}>{referrals}{scans}{stays}</View>
          <View style={{ flex: 1, gap: 16 }}>{tests}{rx}</View>
        </View>
      ) : <>{referrals}{tests}{scans}{rx}{stays}</>) : null}
    </Screen>
  );
}

function Section({ icon, title, empty, n, children }: { icon: IconName; title: string; empty: string; n: number; children: React.ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon name={icon} color={colors.primary} size={20} />
        <SectionTitle>{title}</SectionTitle>
      </View>
      {n === 0 ? <Text color={colors.muted}>{empty}</Text> : children}
    </View>
  );
}

function Item({ accent, title, tag, lines, action }: { accent: string; title: string; tag: React.ReactNode; lines: string[]; action?: React.ReactNode }) {
  return (
    <Card accent={accent} style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <Text variant="bodyStrong" style={{ flexShrink: 1 }}>{title}</Text>
        {tag}
      </View>
      {lines.filter(Boolean).map((l, i) => <Text key={i} variant="small" color={colors.textSoft}>{l}</Text>)}
      {action ? <View style={{ flexDirection: 'row' }}>{action}</View> : null}
    </Card>
  );
}
