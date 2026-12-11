import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { api } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { Button, Card, colors, ErrorView, Field, Icon, Loading, Notice, PressableScale, Screen, StatusTabs, Tag, Text, useLayout } from '@/ui';
import { BrandBar } from '@/features/Shell';
import { staffMe } from '@/features/clinician';
import { ageOf } from '@/features/hospital';
import type { ImagingOrder } from '@/features/radiology';

type Status = 'ordered' | 'scheduled' | 'performed' | 'reported';

/** Radiology worklist: requests to book, patients booked, scans to report, reports sent. */
export default function Radiology() {
  const t = useT();
  const { tc, dateTime, d } = useLang();
  const { wide } = useLayout();
  const { signOut } = useSession();
  const [tab, setTab] = useState<Status>('ordered');
  const [q, setQ] = useState('');
  const me = useQuery(staffMe);
  const summary = useQuery({ queryKey: ['radiology', 'summary'], queryFn: () => api<{ centre: { name: string; city: string } | null; ordered: number; scheduled: number; performed: number; reported: number; urgent: number }>('/radiology/summary') });
  const list = useQuery({ queryKey: ['radiology', 'list', tab, q], queryFn: () => api<ImagingOrder[]>(`/radiology/orders?status=${tab}&q=${encodeURIComponent(q.trim())}`) });
  const s = summary.data;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bgMid }}>
      {!wide ? <BrandBar subtitle={t('radiology.appName')} /> : null}
      <Screen topInset={wide} maxWidth={1000} refreshing={list.isRefetching} onRefresh={() => { void list.refetch(); void summary.refetch(); }}>
        <View style={{ gap: 4 }}>
          <Text color={colors.muted}>{me.data ? tc(me.data.fullName) : ''}</Text>
          <Text variant={wide ? 'display' : 'h1'} accessibilityRole="header">{s?.centre ? tc(s.centre.name) : t('radiology.appName')}</Text>
          <Text color={colors.muted}>{t('radiology.department')}</Text>
        </View>
        {s?.urgent ? <Notice tone="danger" title={t('radiology.urgentTitle', { n: d(String(s.urgent)) })}>{t('radiology.urgentText')}</Notice> : null}
        <Field label={t('lab.search')} value={q} onChangeText={setQ} placeholder={t('radiology.searchPlaceholder')} />
        <StatusTabs<Status> value={tab} onChange={setTab} options={[
          { key: 'ordered', label: t('radiology.toBook'), count: s?.ordered },
          { key: 'scheduled', label: t('radiology.booked'), count: s?.scheduled },
          { key: 'performed', label: t('radiology.toReport'), count: s?.performed, alert: !!s?.performed },
          { key: 'reported', label: t('radiology.reported'), count: s?.reported },
        ]} />
        {list.isLoading ? <Loading /> : list.isError ? <ErrorView onRetry={() => void list.refetch()} /> : null}
        {list.data?.length === 0 ? <Text color={colors.muted}>{t('lab.empty')}</Text> : null}
        {list.data?.map((o) => (
          <PressableScale key={o.id} onPress={() => router.push(`/radiology/order/${o.id}`)} accessibilityRole="link">
            <Card accent={o.priority === 'URGENT' && o.status !== 'REPORTED' ? colors.emergency : colors.link} style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                {o.priority === 'URGENT' ? <Tag label={t('orders.urgent')} tone="BAD" /> : <Tag label={t('orders.routine')} />}
                <Tag label={t(`radiology.mod${o.modality}`)} tone="INFO" />
                {o.contrast ? <Tag label={t('radiology.contrast')} tone="WARN" /> : null}
                {o.critical ? <Tag label={t('radiology.critical')} tone="BAD" /> : null}
                <Text variant="small" color={colors.muted}>{d(o.reference)} · {dateTime(o.scheduledAt ?? o.createdAt)}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text variant="h3">{tc(o.bodyPart)}</Text>
                  <Text>{tc(o.patient.fullName)} · {d(String(ageOf(o.patient.dateOfBirth)))} · {d(o.patient.khsId)}</Text>
                </View>
                <Icon name="forward" color={colors.link} size={20} />
              </View>
              <Text variant="small" color={colors.muted} numberOfLines={2}>{tc(o.clinicalQuestion)}</Text>
            </Card>
          </PressableScale>
        ))}
        {!wide ? <Button title={t('menu.signOut')} kind="ghost" onPress={() => void signOut().then(() => router.replace('/clinician-sign-in'))} /> : null}
      </Screen>
    </View>
  );
}
