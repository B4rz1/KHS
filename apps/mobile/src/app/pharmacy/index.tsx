import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { Button, Card, colors, ErrorView, Field, Loading, Notice, Screen, SectionTitle, Tag, Text, useLayout } from '@/ui';
import { HeroButton, StaffHero } from '@/features/StaffHero';
import { BrandBar } from '@/features/Shell';
import { dobIso, staffMe } from '@/features/clinician';

type Status = 'todo' | 'ready' | 'collected';
interface Rx {
  id: string; status: string; source: 'RENEWAL' | 'NEW'; createdAt: string; approvedAt: string | null; readyAt: string | null; collectedAt: string | null; prescriber: string | null;
  patient: { id: string; fullName: string; khsId: string; dateOfBirth: string; phone: string | null };
  items: { name: string; dose: string; quantity: string; instructions: string | null }[];
}

/** Pharmacy portal: electronic prescriptions to prepare, ready to collect, and handed over. */
export default function Pharmacy() {
  const t = useT();
  const { tc } = useLang();
  const { wide } = useLayout();
  const { signOut } = useSession();
  const [tab, setTab] = useState<Status>('todo');
  const [q, setQ] = useState('');
  const me = useQuery(staffMe);
  const summary = useQuery({ queryKey: ['pharmacy', 'summary'], queryFn: () => api<{ pharmacy: { name: string; city: string; address: string | null } | null; todo: number; ready: number; collected: number }>('/pharmacy/summary') });
  const list = useQuery({ queryKey: ['pharmacy', 'list', tab, q], queryFn: () => api<Rx[]>(`/pharmacy/prescriptions?status=${tab}&q=${encodeURIComponent(q.trim())}`) });
  const s = summary.data;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgMid }}>
      {!wide ? <BrandBar subtitle={t('pharmacy.appName')} /> : null}
      <Screen topInset={wide} maxWidth={1000} refreshing={list.isRefetching} onRefresh={() => { void list.refetch(); void summary.refetch(); }}>
        <StaffHero eyebrow={t('pharmacy.appName')} person={me.data ? tc(me.data.fullName) : undefined} title={s?.pharmacy ? tc(s.pharmacy.name) : t('pharmacy.appName')}
          subtitle={s?.pharmacy ? tc(s.pharmacy.address?.includes(s.pharmacy.city) ? s.pharmacy.address : [s.pharmacy.address, s.pharmacy.city].filter(Boolean).join(', ')) : undefined}
          stats={[
            { key: 'todo', label: t('pharmacy.todo'), value: s?.todo, icon: 'pill', alert: true, active: tab === 'todo', onPress: () => setTab('todo') },
            { key: 'ready', label: t('pharmacy.ready'), value: s?.ready, icon: 'box', active: tab === 'ready', onPress: () => setTab('ready') },
            { key: 'collected', label: t('pharmacy.collected'), value: s?.collected, icon: 'check', active: tab === 'collected', onPress: () => setTab('collected') },
          ]}>
          {!wide ? <HeroButton title={t('stock.title')} icon="box" onPress={() => router.push('/pharmacy/stock')} /> : null}
          {!wide ? <HeroButton title={t('medcheck.title')} icon="shield" onPress={() => router.push('/pharmacy/check')} /> : null}
        </StaffHero>
        <Notice tone="info">{t('pharmacy.intro')}</Notice>
        <Field label={t('pharmacy.search')} value={q} onChangeText={setQ} placeholder={t('pharmacy.searchPlaceholder')} />
        <SectionTitle>{t(tab === 'todo' ? 'pharmacy.todo' : tab === 'ready' ? 'pharmacy.ready' : 'pharmacy.collected')}</SectionTitle>
        {list.isLoading ? <Loading /> : list.isError ? <ErrorView onRetry={() => void list.refetch()} /> : null}
        {list.data?.length === 0 ? <Text color={colors.muted}>{t('pharmacy.empty')}</Text> : null}
        {list.data?.map((r) => <RxCard key={r.id} r={r} />)}
        {!wide ? <Button title={t('menu.signOut')} kind="ghost" onPress={() => void signOut().then(() => router.replace('/clinician-sign-in'))} /> : null}
      </Screen>
    </View>
  );
}

function RxCard({ r }: { r: Rx }) {
  const t = useT();
  const { tc, date, dateTime, d } = useLang();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const act = async (to: 'ready' | 'collected') => {
    setBusy(true);
    setError(null);
    try {
      await api(`/pharmacy/prescriptions/${r.id}/${to}`, { method: 'POST' });
      await qc.invalidateQueries({ queryKey: ['pharmacy'] });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card accent={r.status === 'APPROVED' ? colors.primary : r.status === 'READY' ? colors.link : colors.border} style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ gap: 2, flex: 1, minWidth: 200 }}>
          <Text variant="h3">{tc(r.patient.fullName)}</Text>
          <Text color={colors.muted}>{d(`${r.patient.khsId}`)} · {t('profile.dateOfBirth')} {date(dobIso(r.patient.dateOfBirth))}</Text>
        </View>
        <Tag label={r.source === 'NEW' ? t('pharmacy.newRx') : t('pharmacy.repeatRx')} tone={r.source === 'NEW' ? 'INFO' : 'NEUTRAL'} />
      </View>
      <View style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, gap: 10 }}>
        {r.items.map((m, i) => (
          <View key={i} style={{ gap: 2 }}>
            <Text variant="bodyStrong">{tc(m.name)}</Text>
            <Text>{tc(m.dose)} · {tc(m.quantity)}</Text>
            {m.instructions ? <Text variant="small" color={colors.muted}>{tc(m.instructions)}</Text> : null}
          </View>
        ))}
      </View>
      <Text variant="small" color={colors.muted}>
        {r.prescriber ? `${t('pharmacy.prescribedBy')} ${tc(r.prescriber)} · ` : ''}{dateTime(r.approvedAt ?? r.createdAt)}
        {r.collectedAt ? ` · ${t('pharmacy.collectedAt')} ${dateTime(r.collectedAt)}` : ''}
      </Text>
      {error ? <Text color={colors.emergency}>{error}</Text> : null}
      {r.status === 'APPROVED' ? (
        <Button title={t('pharmacy.markReady')} loading={busy} onPress={() => void act('ready')} />
      ) : r.status === 'READY' ? (
        checked ? (
          <View style={{ gap: 10 }}>
            <Notice tone="warn">{t('pharmacy.checkId')}</Notice>
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
              <Button title={t('pharmacy.handOver')} loading={busy} onPress={() => void act('collected')} />
              <Button title={t('common.cancel')} kind="secondary" onPress={() => setChecked(false)} />
            </View>
          </View>
        ) : (
          <Button title={t('pharmacy.handOver')} kind="secondary" onPress={() => setChecked(true)} />
        )
      ) : null}
    </Card>
  );
}
