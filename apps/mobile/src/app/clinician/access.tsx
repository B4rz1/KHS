import { useQuery } from '@tanstack/react-query';
import { View } from 'react-native';
import { api } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { Card, colors, ErrorView, IconTile, Loading, Notice, Screen, SectionTitle, Stat, StatGrid, Text, useLayout, type IconName } from '@/ui';
import type { AccessPolicy, Capability } from '@/features/access';

interface StaffAccess {
  fullName: string;
  licence: string;
  role: string;
  capabilities: Capability[];
  allCapabilities: Capability[];
  policy: AccessPolicy;
  opened30d: number;
  emergency30d: number;
  emergency: { at: string; patient: string; reason: string | null }[];
}

/** My access: what my role allows, the rules I work under, and my own audit trail. */
export default function StaffAccessPage() {
  const t = useT();
  const { d, dateTime } = useLang();
  const { desktop } = useLayout();
  const q = useQuery({ queryKey: ['clinician', 'access'], queryFn: () => api<StaffAccess>('/clinician/access') });
  const a = q.data;
  const p = a?.policy;
  return (
    <Screen back title={t('access.myAccess')} subtitle={t('access.mySubtitle')} maxWidth={1100} refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
      {a && p ? (
        <>
          <StatGrid>
            <Stat icon="user" label={t('access.yourRole')} value={t(`ministry.role${a.role}`)} hint={a.licence} />
            <Stat icon="record" label={t('access.opened30')} value={d(String(a.opened30d))} />
            <Stat icon="alert" label={t('access.emergency30')} value={d(String(a.emergency30d))} tone={a.emergency30d > 5 ? 'warn' : 'default'} />
            <Stat icon="clock" label={t('access.idle')} value={t('access.minutes', { n: d(String(p.STAFF_IDLE_MINUTES)) })} />
          </StatGrid>
          <View style={{ flexDirection: desktop ? 'row' : 'column', gap: 16, alignItems: 'flex-start' }}>
            <View style={{ flex: desktop ? 1 : undefined, gap: 12, width: '100%' }}>
              <SectionTitle>{t('access.youCan')}</SectionTitle>
              <Card style={{ gap: 8 }}>
                {a.allCapabilities.map((c) => {
                  const yes = a.capabilities.includes(c);
                  return (
                    <View key={c} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, opacity: yes ? 1 : 0.5 }}>
                      <Text variant="bodyStrong" color={yes ? colors.okFg : colors.muted} style={{ width: 18 }}>{yes ? '✓' : '–'}</Text>
                      <Text style={{ flex: 1 }} color={yes ? colors.text : colors.muted}>{t(`access.cap.${c}`)}</Text>
                    </View>
                  );
                })}
              </Card>
            </View>
            <View style={{ flex: desktop ? 1 : undefined, gap: 12, width: '100%' }}>
              <SectionTitle>{t('access.rulesTitle')}</SectionTitle>
              <Card style={{ gap: 10 }}>
                {([
                  ['stethoscope', t('access.rule1', { days: d(String(p.RELATIONSHIP_DAYS)) })],
                  ['alert', t('access.rule2', { h: d(String(p.BREAK_GLASS_HOURS)) })],
                  ['users', t('access.rule3')],
                  ['lock', t('access.rule4')],
                  ['clock', t('access.rule5', { n: d(String(p.STAFF_IDLE_MINUTES)) })],
                ] as [IconName, string][]).map(([icon, text]) => (
                  <View key={text} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                    <IconTile name={icon} soft size={32} />
                    <Text style={{ flex: 1 }} color={colors.textSoft}>{text}</Text>
                  </View>
                ))}
              </Card>
            </View>
          </View>
          <SectionTitle>{t('access.myEmergency')}</SectionTitle>
          {a.emergency.length === 0 ? <Text color={colors.muted}>{t('access.noEmergency')}</Text> : null}
          {a.emergency.map((e, i) => (
            <Card key={i} accent={colors.emergency} style={{ gap: 4 }}>
              <Text variant="bodyStrong">{e.patient}</Text>
              <Text variant="small" color={colors.muted}>{dateTime(e.at)}</Text>
              {e.reason ? <Text color={colors.textSoft}>“{e.reason}”</Text> : null}
            </Card>
          ))}
          <Notice tone="info">{t('access.auditNote')}</Notice>
        </>
      ) : null}
    </Screen>
  );
}
