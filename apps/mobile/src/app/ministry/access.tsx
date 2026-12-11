import { useQuery } from '@tanstack/react-query';
import { View } from 'react-native';
import { api } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { BarList, Card, colors, ErrorView, Loading, Notice, Screen, SectionTitle, Stat, StatGrid, Text, useLayout } from '@/ui';
import { RoleMatrix, type AccessPolicy, type Capability } from '@/features/access';

interface Audit {
  days: number;
  policy: AccessPolicy;
  totals: { recordOpens: number; emergencyAccess: number; activeStaff: number };
  roles: { role: string; count: number }[];
  allCapabilities: Capability[];
  matrix: { role: string; capabilities: Capability[] }[];
  topFacilities: { facility: string; events: number }[];
  emergency: { at: string; who: string; licence: string | null; facility: string | null; patient: string; reason: string | null }[];
}

/** National access audit: who opens records, emergency access, and the role rules. */
export default function MinistryAccess() {
  const t = useT();
  const { tc, d, dateTime } = useLang();
  const { desktop } = useLayout();
  const q = useQuery({ queryKey: ['ministry', 'access'], queryFn: () => api<Audit>('/ministry/access-audit') });
  const a = q.data;
  const n = (x: number) => d(x.toLocaleString('en'));
  return (
    <Screen back title={t('access.auditTitle')} subtitle={t('access.auditSubtitle', { n: d('30') })} maxWidth={1240} refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
      {a ? (
        <>
          <StatGrid>
            <Stat icon="record" label={t('access.recordOpens')} value={n(a.totals.recordOpens)} />
            <Stat icon="alert" label={t('access.emergencyOpens')} value={n(a.totals.emergencyAccess)} tone={a.totals.emergencyAccess ? 'warn' : 'good'} />
            <Stat icon="users" label={t('access.activeStaff')} value={n(a.totals.activeStaff)} />
            <Stat icon="clock" label={t('access.idle')} value={t('access.minutes', { n: d(String(a.policy.STAFF_IDLE_MINUTES)) })} />
          </StatGrid>
          <View style={{ flexDirection: desktop ? 'row' : 'column', gap: 16, alignItems: 'flex-start' }}>
            <View style={{ flex: desktop ? 1 : undefined, gap: 12, width: '100%' }}>
              <SectionTitle>{t('access.byFacility')}</SectionTitle>
              <Card>
                {a.topFacilities.length ? <BarList digits={d} rows={a.topFacilities.map((f) => ({ key: f.facility, label: tc(f.facility), value: f.events }))} /> : <Text color={colors.muted}>{t('access.none')}</Text>}
              </Card>
            </View>
            <View style={{ flex: desktop ? 1 : undefined, gap: 12, width: '100%' }}>
              <SectionTitle>{t('access.staffByRole')}</SectionTitle>
              <Card>
                <BarList digits={d} rows={a.roles.map((r) => ({ key: r.role, label: t(`ministry.role${r.role}`), value: r.count }))} />
              </Card>
            </View>
          </View>
          <SectionTitle>{t('access.emergencyList')}</SectionTitle>
          {a.emergency.length === 0 ? <Notice tone="ok">{t('access.noEmergencyNational')}</Notice> : null}
          {a.emergency.map((e, i) => (
            <Card key={i} accent={colors.emergency} style={{ gap: 4 }}>
              <Text variant="bodyStrong">{tc(e.who)}{e.licence ? ` · ${e.licence}` : ''}</Text>
              <Text variant="small" color={colors.muted}>{dateTime(e.at)}{e.facility ? ` · ${tc(e.facility)}` : ''} · {t('access.patient')} {e.patient}</Text>
              {e.reason ? <Text color={colors.textSoft}>“{e.reason}”</Text> : null}
            </Card>
          ))}
          <SectionTitle>{t('access.matrixTitle')}</SectionTitle>
          <Text color={colors.textSoft}>{t('access.matrixNote')}</Text>
          <RoleMatrix matrix={a.matrix} all={a.allCapabilities} />
          <Notice tone="info">{t('access.maskNote')}</Notice>
        </>
      ) : null}
    </Screen>
  );
}
