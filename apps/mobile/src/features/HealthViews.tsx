import { View } from 'react-native';
import { useLang, useT } from '@/lib/i18n';
import { Card, colors, Meter, Text, TrendChart, useLayout } from '@/ui';
import { DOSE_TONE, FLAG_TONE, fmt, type Dose, type Flag, type HealthSummary } from './health';

const SERIES_COLORS = [colors.primary, colors.link];

/** Trend charts for each measurement, with the healthy limit drawn as a dashed line. */
export function MeasurementCharts({ h }: { h: HealthSummary }) {
  const t = useT();
  const { d, date } = useLang();
  const { desktop } = useLayout();
  const xl = (x: string) => date(x);
  const charts: { key: string; title: string; latest: string; flag?: Flag; series: { label: string; color: string; points: { x: string; y: number }[] }[]; ref?: { value: number; label: string }; decimals: number; note: string }[] = [];
  const S = h.series, L = h.latest, R = h.ranges;
  if (S.BP_SYS?.length) charts.push({
    key: 'bp', title: t('health.bp'), latest: L.BP_SYS && L.BP_DIA ? `${fmt(L.BP_SYS.value)}/${fmt(L.BP_DIA.value)} mmHg` : '', flag: L.BP_SYS?.flag,
    series: [{ label: t('health.systolic'), color: SERIES_COLORS[0]!, points: S.BP_SYS.map((p) => ({ x: p.takenAt, y: p.value })) }, ...(S.BP_DIA ? [{ label: t('health.diastolic'), color: SERIES_COLORS[1]!, points: S.BP_DIA.map((p) => ({ x: p.takenAt, y: p.value })) }] : [])],
    ref: R.BP_SYS?.high ? { value: R.BP_SYS.high, label: t('health.limit') } : undefined, decimals: 0, note: t('health.bpNote'),
  });
  const one = (code: string, title: string, note: string) => {
    if (!S[code]?.length) return;
    const r = R[code]!;
    charts.push({ key: code, title, latest: L[code] ? `${fmt(L[code]!.value, r.decimals)} ${r.unit}` : '', flag: L[code]?.flag, series: [{ label: title, color: colors.primary, points: S[code]!.map((p) => ({ x: p.takenAt, y: p.value })) }], ref: r.high ? { value: r.high, label: t('health.limit') } : undefined, decimals: r.decimals, note });
  };
  one('HBA1C', t('health.hba1c'), t('health.hba1cNote'));
  one('GLUCOSE', t('health.glucose'), t('health.glucoseNote'));
  one('WEIGHT', t('health.weight'), h.bmi ? t('health.bmiNote', { bmi: d(String(h.bmi)) }) : '');
  one('CHOLESTEROL', t('health.cholesterol'), t('health.cholesterolNote'));
  one('PULSE', t('health.pulse'), '');
  if (!charts.length) return <Text color={colors.muted}>{t('health.none')}</Text>;
  return (
    <View style={{ flexDirection: desktop ? 'row' : 'column', flexWrap: 'wrap', gap: 16 }}>
      {charts.map((c) => (
        <Card key={c.key} style={{ gap: 10, flexBasis: desktop ? '48%' : 'auto', flexGrow: 1 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text variant="h3">{c.title}</Text>
              <Text variant="small" color={colors.muted}>{t('health.latest')} {d(c.latest)}</Text>
            </View>
            {c.flag ? <Text variant="caption" weight={700} color={FLAG_TONE[c.flag].fg} style={{ backgroundColor: FLAG_TONE[c.flag].bg, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' }}>{t(FLAG_TONE[c.flag].key)}</Text> : null}
          </View>
          <TrendChart series={c.series} reference={c.ref} format={(v) => fmt(v, c.decimals)} xLabel={xl} digits={d} />
          {c.note ? <Text variant="small" color={colors.textSoft}>{c.note}</Text> : null}
        </Card>
      ))}
    </View>
  );
}

/** The vaccination schedule as a timeline grouped by age, with given, due and overdue doses. */
export function VaccinationSchedule({ doses, action }: { doses: Dose[]; action?: (d: Dose) => React.ReactNode }) {
  const t = useT();
  const { tc, d, date } = useLang();
  const groups = new Map<string, Dose[]>();
  for (const x of doses) groups.set(x.age, [...(groups.get(x.age) ?? []), x]);
  return (
    <View style={{ gap: 0 }}>
      {[...groups.entries()].map(([age, list], gi) => {
        const worst = list.some((x) => x.status === 'OVERDUE') ? 'OVERDUE' : list.some((x) => x.status === 'DUE') ? 'DUE' : list.every((x) => x.status === 'GIVEN') ? 'GIVEN' : 'UPCOMING';
        const tone = DOSE_TONE[worst];
        return (
          <View key={age} style={{ flexDirection: 'row', gap: 14 }}>
            <View style={{ alignItems: 'center', width: 22 }}>
              <View style={{ width: 2, flex: gi === 0 ? 0 : 1, minHeight: 14, backgroundColor: gi === 0 ? 'transparent' : colors.border }} />
              <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: tone.dot, borderWidth: 3, borderColor: colors.white }} />
              <View style={{ width: 2, flex: 1, backgroundColor: gi === groups.size - 1 ? 'transparent' : colors.border }} />
            </View>
            <View style={{ flex: 1, paddingVertical: 8, gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text variant="h3">{tc(age)}</Text>
                <Text variant="caption" color={colors.muted}>{date(`${list[0]!.dueDate}T00:00:00.000Z`)}</Text>
              </View>
              {list.map((x) => {
                const c = DOSE_TONE[x.status];
                return (
                  <View key={`${x.vaccine}${x.dose}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.white, borderRadius: 12, borderWidth: 1, borderColor: x.status === 'OVERDUE' ? colors.emergencyBorder : colors.border2, padding: 12, flexWrap: 'wrap' }}>
                    <View style={{ flex: 1, minWidth: 180, gap: 2 }}>
                      <Text variant="bodyStrong">{tc(x.name)} <Text variant="small" color={colors.muted}>{t('vax.doseN', { n: d(String(x.dose)) })}</Text></Text>
                      {x.givenAt ? <Text variant="caption" color={colors.muted}>{t('vax.givenOn', { date: date(x.givenAt) })}{x.facility ? ` · ${tc(x.facility)}` : ''}{x.batchNo ? ` · ${t('medcheck.batch')} ${x.batchNo}` : ''}</Text> : null}
                    </View>
                    <Text variant="caption" weight={700} color={c.fg} style={{ backgroundColor: c.bg, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' }}>{t(`vax.status${x.status}`)}</Text>
                    {action ? action(x) : null}
                  </View>
                );
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** Progress through the schedule. */
export function VaccinationProgress({ counts }: { counts: { given: number; due: number; overdue: number; total: number } }) {
  const t = useT();
  const { d } = useLang();
  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
        <Text variant="h3">{t('vax.progress', { given: d(String(counts.given)), total: d(String(counts.total)) })}</Text>
        {counts.overdue ? <Text variant="smallStrong" color={colors.emergency}>{t('vax.overdueN', { n: d(String(counts.overdue)) })}</Text> : counts.due ? <Text variant="smallStrong" color="#B35C00">{t('vax.dueN', { n: d(String(counts.due)) })}</Text> : <Text variant="smallStrong" color={colors.primary}>{t('vax.upToDate')}</Text>}
      </View>
      <Meter value={counts.given} max={counts.total} color={colors.primary} height={12} />
    </Card>
  );
}
