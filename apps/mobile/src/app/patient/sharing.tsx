import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { View } from 'react-native';
import { api } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { Button, Card, Chip, colors, ErrorView, IconTile, Loading, Notice, Screen, SectionTitle, Text, useLayout, type IconName } from '@/ui';
import { ToggleRow } from '@/features/controls';
import type { AccessPolicy } from '@/features/access';

type Reason = 'APPOINTMENT' | 'MESSAGES' | 'EMERGENCY_DEPT' | 'ADMISSION' | 'REFERRAL';
interface Sharing {
  privateSector: boolean;
  policy: AccessPolicy;
  links: { facilityId: string; facility: string; city: string; sector: 'PUBLIC' | 'PRIVATE'; reason: Reason; at: string }[];
  emergencyAccess: { at: string; who: string; facility: string | null; reason: string | null }[];
}

const REASON_ICON: Record<Reason, IconName> = { APPOINTMENT: 'calendar', MESSAGES: 'message', EMERGENCY_DEPT: 'ambulance', ADMISSION: 'bed', REFERRAL: 'forward' };

/** Who can see my record right now, why, and my choices about it. */
export default function SharingPage() {
  const t = useT();
  const { tc, d, date, dateTime } = useLang();
  const { desktop } = useLayout();
  const { actingFor } = useSession();
  const qc = useQueryClient();
  const key = ['sharing', actingFor ?? 'self'];
  const q = useQuery({ queryKey: key, queryFn: () => api<Sharing>('/record/sharing') });
  const set = useMutation({
    mutationFn: (privateSector: boolean) => api<{ privateSector: boolean }>('/record/sharing', { method: 'POST', body: { privateSector } }),
    onMutate: (privateSector) => qc.setQueryData<Sharing>(key, (s) => (s ? { ...s, privateSector } : s)),
    onSettled: () => void qc.invalidateQueries({ queryKey: key }),
  });
  const s = q.data;
  // One row per facility, with every reason it has.
  const byFacility = new Map<string, { facility: string; city: string; sector: string; reasons: Reason[]; at: string }>();
  s?.links.forEach((l) => {
    const f = byFacility.get(l.facilityId) ?? { facility: l.facility, city: l.city, sector: l.sector, reasons: [], at: l.at };
    if (!f.reasons.includes(l.reason)) f.reasons.push(l.reason);
    if (l.at > f.at) f.at = l.at;
    byFacility.set(l.facilityId, f);
  });
  const p = s?.policy;
  return (
    <Screen back title={t('sharing.title')} subtitle={t('sharing.subtitle')} maxWidth={1100} refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
      {s && p ? (
        <View style={{ flexDirection: desktop ? 'row' : 'column', gap: 16, alignItems: 'flex-start' }}>
          <View style={{ flex: desktop ? 3 : undefined, gap: 12, width: '100%' }}>
            {s.emergencyAccess.length ? (
              <Notice tone="warn" title={t('sharing.emergencyTitle', { n: d(String(s.emergencyAccess.length)) })}>{t('sharing.emergencyText')}</Notice>
            ) : null}
            <SectionTitle>{t('sharing.whoNow')}</SectionTitle>
            {byFacility.size === 0 ? <Text color={colors.muted}>{t('sharing.nobody')}</Text> : null}
            {[...byFacility.entries()].map(([id, f]) => (
              <Card key={id} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <IconTile name={REASON_ICON[f.reasons[0]!]} soft size={40} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text variant="bodyStrong">{tc(f.facility)}</Text>
                  <Text variant="small" color={colors.muted}>{tc(f.city)} · {f.reasons.map((r) => t(`sharing.reason.${r}`)).join(' · ')}</Text>
                  <Text variant="caption" color={colors.muted}>{t('sharing.until', { date: date(new Date(new Date(f.at).getTime() + p.RELATIONSHIP_DAYS * 86400_000).toISOString()) })}</Text>
                </View>
                <Chip label={t(f.sector === 'PRIVATE' ? 'sharing.private' : 'sharing.public')} tone={f.sector === 'PRIVATE' ? 'WARN' : 'OK'} />
              </Card>
            ))}
            <SectionTitle>{t('sharing.emergencyLog')}</SectionTitle>
            {s.emergencyAccess.length === 0 ? <Text color={colors.muted}>{t('sharing.noEmergency')}</Text> : null}
            {s.emergencyAccess.map((e, i) => (
              <Card key={i} accent={colors.emergency} style={{ gap: 4 }}>
                <Text variant="bodyStrong">{tc(e.who)}{e.facility ? ` · ${tc(e.facility)}` : ''}</Text>
                <Text variant="small" color={colors.muted}>{dateTime(e.at)}</Text>
                {e.reason ? <Text color={colors.textSoft}>“{e.reason}”</Text> : null}
              </Card>
            ))}
            <Button title={t('record.accessLog')} kind="ghost" onPress={() => router.push('/patient/record/access-log')} />
          </View>
          <View style={{ flex: desktop ? 2 : undefined, gap: 12, width: '100%' }}>
            <Card style={{ gap: 4 }}>
              <Text variant="title">{t('sharing.choices')}</Text>
              <ToggleRow title={t('sharing.publicTitle')} subtitle={t('sharing.publicText')} value locked lockedLabel={t('sharing.required')} />
              <ToggleRow title={t('sharing.privateTitle')} subtitle={t('sharing.privateText')} value={s.privateSector} onChange={(v) => set.mutate(v)} />
              {set.isError ? <Text variant="small" color={colors.badFg}>{t('common.error')}</Text> : null}
            </Card>
            <Card style={{ gap: 10 }}>
              <Text variant="title">{t('sharing.rulesTitle')}</Text>
              {([
                ['stethoscope', t('sharing.rule1', { days: d(String(p.RELATIONSHIP_DAYS)) })],
                ['calendar', t('sharing.rule2')],
                ['alert', t('sharing.rule3', { h: d(String(p.BREAK_GLASS_HOURS)) })],
                ['lock', t('sharing.rule4')],
                ['users', t('sharing.rule5')],
              ] as [IconName, string][]).map(([icon, text]) => (
                <View key={text} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                  <IconTile name={icon} soft size={32} />
                  <Text style={{ flex: 1 }} color={colors.textSoft}>{text}</Text>
                </View>
              ))}
            </Card>
          </View>
        </View>
      ) : null}
    </Screen>
  );
}
