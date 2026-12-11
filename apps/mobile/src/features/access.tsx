import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { monthName } from '@khs/i18n';
import { useLang, useT } from '@/lib/i18n';
import { Chip, colors, IconTile, PressableScale, Text, useLayout, type Hue, type IconName } from '@/ui';

export type Dept = 'CLINIC' | 'REFERRAL' | 'LAB' | 'IMAGING' | 'PHARMACY' | 'EMERGENCY' | 'WARD' | 'VACCINATION';

export interface TimelineEvent {
  id: string;
  at: string;
  dept: Dept;
  detail: string;
  place: string | null;
  status: string;
  reference: string | null;
}

export interface AccessPolicy {
  BREAK_GLASS_HOURS: number;
  RELATIONSHIP_DAYS: number;
  STAFF_IDLE_MINUTES: number;
  ACCESS_LOG_DAYS: number;
}

export type Capability = 'READ_RECORD' | 'WRITE_RECORD' | 'PRESCRIBE' | 'ORDER_TESTS' | 'REFER' | 'BREAK_GLASS' | 'HOSPITAL_FLOW' | 'DISPENSE' | 'RESULT_LABS' | 'REPORT_IMAGING' | 'NATIONAL_REGISTERS' | 'POPULATION_DATA';

export const DEPT: Record<Dept, { icon: IconName; hue: Hue }> = {
  CLINIC: { icon: 'stethoscope', hue: 'emerald' },
  REFERRAL: { icon: 'forward', hue: 'indigo' },
  LAB: { icon: 'flask', hue: 'amber' },
  IMAGING: { icon: 'xray', hue: 'sky' },
  PHARMACY: { icon: 'pill', hue: 'violet' },
  EMERGENCY: { icon: 'ambulance', hue: 'rose' },
  WARD: { icon: 'bed', hue: 'blue' },
  VACCINATION: { icon: 'syringe', hue: 'teal' },
};

const GOOD = ['ATTENDED', 'ACCEPTED', 'RESULTED', 'REPORTED', 'COLLECTED', 'READY', 'DISCHARGED', 'APPROVED'];
const BAD = ['CANCELLED', 'DECLINED', 'NO_SHOW'];
export function statusTone(s: string): string {
  if (s.startsWith('DOSE_')) return 'OK';
  if (GOOD.includes(s)) return 'OK';
  if (BAD.includes(s)) return 'BAD';
  return 'INFO';
}

/**
 * Every department's events for one patient in one list: clinics, referrals,
 * labs, scans, pharmacy, emergency, wards and vaccinations. Filter by department.
 */
export function Timeline({ events }: { events: TimelineEvent[] }) {
  const t = useT();
  const { tc, d, date, lang } = useLang();
  const { wide } = useLayout();
  const [dept, setDept] = useState<Dept | null>(null);
  const counts = useMemo(() => {
    const c = new Map<Dept, number>();
    events.forEach((e) => c.set(e.dept, (c.get(e.dept) ?? 0) + 1));
    return c;
  }, [events]);
  const shown = dept ? events.filter((e) => e.dept === dept) : events;
  // Group by month so a long history stays easy to scan.
  const groups = useMemo(() => {
    const out: { key: string; label: string; items: TimelineEvent[] }[] = [];
    for (const e of shown) {
      const key = e.at.slice(0, 7);
      let g = out[out.length - 1];
      if (!g || g.key !== key) {
        g = { key, label: `${monthName(Number(key.slice(5, 7)) - 1, lang)} ${d(key.slice(0, 4))}`, items: [] };
        out.push(g);
      }
      g.items.push(e);
    }
    return out;
  }, [shown, lang, d]);

  // Scans arrive as "CT · Head": translate the modality code, then the body part.
  const detailText = (e: TimelineEvent) => {
    if (e.dept !== 'IMAGING') return tc(e.detail);
    const [mod, part] = e.detail.split(' · ');
    return `${t(`radiology.mod${mod}`)}${part ? ` · ${tc(part)}` : ''}`;
  };
  const filters: (Dept | null)[] = [null, ...(Object.keys(DEPT) as Dept[]).filter((k) => counts.has(k))];
  return (
    <View style={{ gap: 14 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {filters.map((k) => {
          const on = k === dept;
          return (
            <PressableScale key={k ?? 'all'} onPress={() => setDept(k)} accessibilityRole="tab" accessibilityState={{ selected: on }}
              style={{ minHeight: 40, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 20, borderWidth: 1, borderColor: on ? colors.primary : colors.border, backgroundColor: on ? colors.primary : colors.white }}>
              <Text variant="smallStrong" color={on ? colors.white : colors.text}>{k ? t(`timeline.dept.${k}`) : t('timeline.all')}</Text>
              <Text variant="caption" color={on ? colors.white : colors.muted}>{d(String(k ? counts.get(k) : events.length))}</Text>
            </PressableScale>
          );
        })}
      </ScrollView>
      {shown.length === 0 ? <Text color={colors.muted}>{t('timeline.empty')}</Text> : null}
      {groups.map((g) => (
        <View key={g.key} style={{ gap: 8 }}>
          <Text variant="overline" color={colors.muted}>{g.label}</Text>
          <View style={{ gap: 0 }}>
            {g.items.map((e, i) => {
              const m = DEPT[e.dept];
              const last = i === g.items.length - 1;
              return (
                <View key={`${e.dept}${e.id}`} style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={{ alignItems: 'center', width: 40 }}>
                    <IconTile name={m.icon} hue={m.hue} size={36} soft />
                    {!last ? <View style={{ flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 4 }} /> : null}
                  </View>
                  <View style={{ flex: 1, paddingBottom: last ? 0 : 16, gap: 3 }}>
                    <View style={{ flexDirection: wide ? 'row' : 'column', justifyContent: 'space-between', gap: 4 }}>
                      <Text variant="bodyStrong">{t(`timeline.dept.${e.dept}`)}{e.detail ? ` · ${detailText(e)}` : ''}</Text>
                      <Text variant="small" color={colors.muted}>{date(e.at)}</Text>
                    </View>
                    {e.place ? <Text variant="small" color={colors.textSoft}>{tc(e.place)}</Text> : null}
                    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <Chip label={e.status.startsWith('DOSE_') ? t('vax.doseN', { n: d(e.status.slice(5)) }) : t(`timeline.status.${e.status}`)} tone={statusTone(e.status)} />
                      {e.reference ? <Text variant="caption" color={colors.muted}>{e.reference}</Text> : null}
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

/** The role matrix: which staff role may do what. Mirrors the server's role guards. */
export function RoleMatrix({ matrix, all, highlight }: { matrix: { role: string; capabilities: Capability[] }[]; all: Capability[]; highlight?: string }) {
  const t = useT();
  const { wide } = useLayout();
  if (!wide) {
    // Phones: one card per role listing what it allows.
    return (
      <View style={{ gap: 8 }}>
        {matrix.map((r) => (
          <View key={r.role} style={{ padding: 12, borderRadius: 12, borderWidth: 1, borderColor: r.role === highlight ? colors.primary : colors.border, backgroundColor: colors.white, gap: 6 }}>
            <Text variant="bodyStrong">{t(`ministry.role${r.role}`)}</Text>
            <Text variant="small" color={r.capabilities.length ? colors.textSoft : colors.muted}>
              {r.capabilities.length ? r.capabilities.map((c) => t(`access.cap.${c}`)).join(' · ') : t('access.noClinical')}
            </Text>
          </View>
        ))}
      </View>
    );
  }
  const cell = 92;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.white }}>
        <View style={{ flexDirection: 'row', backgroundColor: colors.bgMid }}>
          <View style={{ width: 170, padding: 10 }}><Text variant="caption" color={colors.muted}>{t('access.role')}</Text></View>
          {all.map((c) => (
            <View key={c} style={{ width: cell, padding: 8, justifyContent: 'flex-end' }}>
              <Text variant="caption" weight={600} color={colors.textSoft}>{t(`access.cap.${c}`)}</Text>
            </View>
          ))}
        </View>
        {matrix.map((r) => (
          <View key={r.role} style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: r.role === highlight ? colors.okBg : undefined }}>
            <View style={{ width: 170, padding: 10, justifyContent: 'center' }}><Text variant="smallStrong">{t(`ministry.role${r.role}`)}</Text></View>
            {all.map((c) => {
              const yes = r.capabilities.includes(c);
              return (
                <View key={c} style={{ width: cell, padding: 10, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={`${t(`ministry.role${r.role}`)}: ${t(`access.cap.${c}`)} ${yes ? t('access.allowed') : t('access.notAllowed')}`}>
                  <Text variant="bodyStrong" color={yes ? colors.okFg : colors.border}>{yes ? '✓' : '–'}</Text>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
