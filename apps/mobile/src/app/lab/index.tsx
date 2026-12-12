import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { api } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { Button, Card, colors, ErrorView, Field, Icon, Loading, Notice, PressableScale, Screen, SectionTitle, Tag, Text, useLayout } from '@/ui';
import { StaffHero } from '@/features/StaffHero';
import { BrandBar } from '@/features/Shell';
import { staffMe } from '@/features/clinician';
import type { LabOrder } from '@/features/lab';

type Status = 'ordered' | 'sample' | 'resulted';

/** Laboratory worklist: new orders, samples in the lab, and results sent. */
export default function Lab() {
  const t = useT();
  const { tc, date, dateTime, d } = useLang();
  const { wide } = useLayout();
  const { signOut } = useSession();
  const [tab, setTab] = useState<Status>('ordered');
  const [q, setQ] = useState('');
  const me = useQuery(staffMe);
  const summary = useQuery({ queryKey: ['lab', 'summary'], queryFn: () => api<{ lab: { name: string; city: string } | null; ordered: number; sample: number; resulted: number; urgent: number }>('/lab/summary') });
  const list = useQuery({ queryKey: ['lab', 'list', tab, q], queryFn: () => api<LabOrder[]>(`/lab/orders?status=${tab}&q=${encodeURIComponent(q.trim())}`) });
  const s = summary.data;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bgMid }}>
      {!wide ? <BrandBar subtitle={t('lab.appName')} /> : null}
      <Screen topInset={wide} maxWidth={1000} refreshing={list.isRefetching} onRefresh={() => { void list.refetch(); void summary.refetch(); }}>
        <StaffHero eyebrow={t('lab.appName')} person={me.data ? tc(me.data.fullName) : undefined} title={s?.lab ? tc(s.lab.name) : t('lab.appName')} subtitle={s?.lab ? tc(s.lab.city) : undefined}
          stats={[
            { key: 'ordered', label: t('lab.new'), value: s?.ordered, icon: 'flask', active: tab === 'ordered', onPress: () => setTab('ordered') },
            { key: 'sample', label: t('lab.inLab'), value: s?.sample, icon: 'drop', active: tab === 'sample', onPress: () => setTab('sample') },
            { key: 'resulted', label: t('lab.resulted'), value: s?.resulted, icon: 'check', active: tab === 'resulted', onPress: () => setTab('resulted') },
            { key: 'urgent', label: t('orders.urgent'), value: s?.urgent, icon: 'alert', alert: true },
          ]} />
        {s?.urgent ? <Notice tone="danger" title={t('lab.urgentTitle', { n: d(String(s.urgent)) })}>{t('lab.urgentText')}</Notice> : null}
        <Field label={t('lab.search')} value={q} onChangeText={setQ} placeholder={t('lab.searchPlaceholder')} />
        <SectionTitle>{t(tab === 'ordered' ? 'lab.new' : tab === 'sample' ? 'lab.inLab' : 'lab.resulted')}</SectionTitle>
        {list.isLoading ? <Loading /> : list.isError ? <ErrorView onRetry={() => void list.refetch()} /> : null}
        {list.data?.length === 0 ? <Text color={colors.muted}>{t('lab.empty')}</Text> : null}
        {list.data?.map((o) => (
          <PressableScale key={o.id} onPress={() => router.push(`/lab/order/${o.id}`)} accessibilityRole="link">
            <Card accent={o.priority === 'URGENT' && o.status !== 'RESULTED' ? colors.emergency : colors.link} style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                {o.priority === 'URGENT' ? <Tag label={t('orders.urgent')} tone="BAD" /> : <Tag label={t('orders.routine')} />}
                <Text variant="small" color={colors.muted}>{d(o.reference)} · {dateTime(o.createdAt)}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text variant="h3">{tc(o.patient.fullName)}</Text>
                  <Text color={colors.muted}>{d(o.patient.khsId)} · {t('profile.dateOfBirth')} {date(`${o.patient.dateOfBirth}T00:00:00.000Z`)}</Text>
                </View>
                <Icon name="forward" color={colors.link} size={20} />
              </View>
              <Text variant="bodyStrong">{o.tests.map((x) => tc(x)).join(' · ')}</Text>
              <Text variant="small" color={colors.muted}>{t('lab.requestedBy')} {tc(o.orderedBy)}{o.from ? `, ${tc(o.from)}` : ''}</Text>
            </Card>
          </PressableScale>
        ))}
        {!wide ? <Button title={t('menu.signOut')} kind="ghost" onPress={() => void signOut().then(() => router.replace('/clinician-sign-in'))} /> : null}
      </Screen>
    </View>
  );
}
