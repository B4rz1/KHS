import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';
import { api } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { Card, Choice, colors, ErrorView, Loading, Notice, Screen, Tag, Text } from '@/ui';
import { GOVERNORATES } from '@/features/ministry';

interface Report {
  id: string; reference: string; disease: string; certainty: 'SUSPECTED' | 'CONFIRMED'; governorate: string; onsetDate: string | null; notes: string | null; createdAt: string; facility: string; reportedBy: string;
  patient: { fullName: string; khsId: string; sex: string; age: number; city: string | null; phone: string | null };
}

/** Disease surveillance: notifiable disease reports from hospitals and clinics, for outbreak response. */
export default function Surveillance() {
  const t = useT();
  const { tc, d, dateTime, date } = useLang();
  const [gov, setGov] = useState<string>('ALL');
  const [disease, setDisease] = useState<string>('ALL');
  const ref = useQuery({ queryKey: ['ministry', 'reference'], queryFn: () => api<{ diseases: string[] }>('/ministry/reference'), staleTime: Infinity });
  const list = useQuery({ queryKey: ['ministry', 'notifications', gov, disease], queryFn: () => api<Report[]>(`/ministry/notifications?${new URLSearchParams({ ...(gov !== 'ALL' ? { governorate: gov } : {}), ...(disease !== 'ALL' ? { disease } : {}) })}`) });
  return (
    <Screen back title={t('ministry.surveillance')} maxWidth={1000} refreshing={list.isRefetching} onRefresh={() => void list.refetch()}>
      <Notice tone="warn">{t('ministry.surveillanceNote')}</Notice>
      <Choice label={t('ministry.governorate')} value={gov} onChange={setGov} options={[{ key: 'ALL', label: t('ministry.allRegion') }, ...GOVERNORATES.map((g) => ({ key: g, label: tc(g) }))]} />
      <Choice label={t('orders.disease')} value={disease} onChange={setDisease} options={[{ key: 'ALL', label: t('ministry.all') }, ...(ref.data?.diseases ?? []).map((x) => ({ key: x, label: tc(x) }))]} />
      {list.isLoading ? <Loading /> : list.isError ? <ErrorView onRetry={() => void list.refetch()} /> : null}
      {list.data?.length === 0 ? <Text color={colors.muted}>{t('ministry.noReports')}</Text> : null}
      {list.data?.map((r) => (
        <Card key={r.id} accent={r.certainty === 'CONFIRMED' ? colors.emergency : '#ED8B00'} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <Text variant="h3">{tc(r.disease)}</Text>
            <Tag label={t(r.certainty === 'CONFIRMED' ? 'orders.confirmed' : 'orders.suspected')} tone={r.certainty === 'CONFIRMED' ? 'BAD' : 'WARN'} />
            <Tag label={tc(r.governorate)} tone="INFO" />
          </View>
          <Text>{tc(r.patient.fullName)} · {d(String(r.patient.age))} · {t(r.patient.sex === 'Female' ? 'hospital.female' : 'hospital.male')} · {d(r.patient.khsId)}{r.patient.city ? ` · ${tc(r.patient.city)}` : ''}{r.patient.phone ? ` · ${d(r.patient.phone)}` : ''}</Text>
          <Text variant="small" color={colors.muted}>{tc(r.facility)} · {tc(r.reportedBy)} · {dateTime(r.createdAt)}{r.onsetDate ? ` · ${t('orders.onset')} ${date(`${r.onsetDate}T00:00:00.000Z`)}` : ''} · {d(r.reference)}</Text>
          {r.notes ? <Text variant="small">{tc(r.notes)}</Text> : null}
        </Card>
      ))}
    </Screen>
  );
}
