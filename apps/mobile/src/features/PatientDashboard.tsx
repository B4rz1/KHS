import { useSession } from '@/lib/session';
import { api } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';
import { dayName, iraqDateKey, iraqDayParts, monthName } from '@khs/i18n';
import { useLang, useT } from '@/lib/i18n';
import type { Appointment } from '@/lib/queries';
import { Button, colors, FONT, Icon, IconTile, PressableScale, Sparkline, surface, Text, useLayout, type Hue, type IconName } from '@/ui';
import { FLAG_TONE, fmt, type Care, type Flag, type HealthSummary } from './health';

interface Action { key: string; icon: IconName; tone: 'ok' | 'info' | 'warn' | 'bad'; title: string; detail: string; href: string }

const TONE: Record<Action['tone'], { hue: Hue; strip: string }> = {
  ok: { hue: 'emerald', strip: '#10B981' },
  info: { hue: 'blue', strip: '#3B82F6' },
  warn: { hue: 'amber', strip: '#F59E0B' },
  bad: { hue: 'rose', strip: '#F43F5E' },
};

const Chevron = () => (
  <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.neutralBg, alignItems: 'center', justifyContent: 'center' }}>
    <Icon name="forward" color={colors.textSoft} size={15} strokeWidth={2.4} />
  </View>
);

/** What needs the patient's attention now, most important first. */
export function useActions(care: Care | undefined, health: HealthSummary | undefined): Action[] {
  const t = useT();
  const { tc, d, dateTime } = useLang();
  const { actingFor } = useSession();
  const sharing = useQuery({ queryKey: ['sharing', actingFor ?? 'self'], queryFn: () => api<{ emergencyAccess: { at: string; who: string }[] }>('/record/sharing'), staleTime: 60_000 });
  const out: (Action & { rank: number })[] = [];
  // Someone opened the record with emergency access in the last week: the patient should know.
  const glass = sharing.data?.emergencyAccess.filter((e) => Date.now() - new Date(e.at).getTime() < 7 * 86400_000) ?? [];
  if (glass.length) out.push({ rank: 1, key: 'glass', icon: 'lock', tone: 'warn', title: t('dash.emergencyOpened', { n: d(String(glass.length)) }), detail: `${tc(glass[0]!.who)} · ${dateTime(glass[0]!.at)}`, href: '/patient/sharing' });
  for (const v of care?.emergency ?? []) out.push({ rank: 0, key: `ed${v.id}`, icon: 'ambulance', tone: 'bad', title: t('care.inEmergency', { place: tc(v.hospital) }), detail: t(v.status === 'WAITING' ? 'care.edWaiting' : 'care.edBeingSeen'), href: '/patient/care' });
  const vac = health?.vaccinations;
  if (vac?.applies && vac.counts.overdue) out.push({ rank: 1, key: 'vax-over', icon: 'syringe', tone: 'bad', title: t('dash.vaxOverdue', { n: d(String(vac.counts.overdue)) }), detail: t('dash.vaxOverdueText'), href: '/patient/vaccinations' });
  else if (vac?.applies && vac.counts.due) out.push({ rank: 2, key: 'vax-due', icon: 'syringe', tone: 'warn', title: t('dash.vaxDue', { n: d(String(vac.counts.due)) }), detail: t('dash.vaxDueText'), href: '/patient/vaccinations' });
  for (const r of care?.prescriptions ?? []) if (r.status === 'READY') out.push({ rank: 2, key: `rx${r.id}`, icon: 'pill', tone: 'ok', title: t('dash.rxReady'), detail: r.pharmacy ? tc(r.pharmacy) : r.medicines.map(tc).join(', '), href: '/patient/prescriptions' });
  for (const s of care?.scans ?? []) if (s.status === 'SCHEDULED' && s.scheduledAt) out.push({ rank: 3, key: `sc${s.id}`, icon: 'xray', tone: 'info', title: t('dash.scanBooked', { scan: t(`radiology.mod${s.modality}`) }), detail: `${dateTime(s.scheduledAt)} · ${tc(s.centre)}`, href: '/patient/care' });
  for (const o of care?.tests ?? []) {
    if (o.status === 'RESULTED' && o.resultedAt && Date.now() - new Date(o.resultedAt).getTime() < 21 * 86400_000) out.push({ rank: 3, key: `lr${o.id}`, icon: 'flask', tone: 'ok', title: t('dash.newResults'), detail: o.tests.map(tc).join(', '), href: '/patient/record/labs' });
    else if (o.status === 'ORDERED') out.push({ rank: 4, key: `lo${o.id}`, icon: 'flask', tone: 'info', title: t('dash.testsToDo'), detail: `${o.tests.map(tc).join(', ')} · ${tc(o.lab)}`, href: '/patient/care' });
  }
  for (const r of care?.referrals ?? []) if (r.status === 'SENT') out.push({ rank: 4, key: `rf${r.id}`, icon: 'send', tone: 'warn', title: t('dash.referralWaiting', { place: tc(r.to) }), detail: t('care.waitingDays', { n: d(String(r.waitingDays)) }), href: '/patient/care' });
  const bp = health?.latest.BP_SYS;
  if (bp && bp.flag === 'HIGH') out.push({ rank: 3, key: 'bp', icon: 'heart', tone: 'warn', title: t('dash.bpHigh'), detail: t('dash.bpHighText'), href: '/patient/health' });
  return out.sort((a, b) => a.rank - b.rank);
}

export function ActionCards({ actions, max = 4 }: { actions: Action[]; max?: number }) {
  const t = useT();
  const { wide } = useLayout();
  if (!actions.length) {
    return (
      <View style={[surface(1), { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 }]}>
        <IconTile name="check" size={44} />
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong">{t('dash.allClear')}</Text>
          <Text variant="small" color={colors.muted}>{t('dash.allClearText')}</Text>
        </View>
      </View>
    );
  }
  return (
    <View style={{ gap: 10 }}>
      {actions.slice(0, max).map((a) => {
        const c = TONE[a.tone];
        return (
          <PressableScale key={a.key} onPress={() => router.push(a.href as never)} accessibilityRole="link" accessibilityLabel={`${a.title}. ${a.detail}`}
            lift
            style={[surface(1), { flexDirection: 'row', alignItems: 'center', gap: 14, padding: wide ? 16 : 14, paddingStart: 20, overflow: 'hidden' }]}>
            <View style={{ position: 'absolute', start: 0, top: 0, bottom: 0, width: 4, backgroundColor: c.strip }} />
            <IconTile name={a.icon} size={46} hue={c.hue} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="bodyStrong">{a.title}</Text>
              <Text variant="small" color={colors.muted} numberOfLines={2}>{a.detail}</Text>
            </View>
            <Chevron />
          </PressableScale>
        );
      })}
    </View>
  );
}

function FlagChip({ flag }: { flag: Flag }) {
  const t = useT();
  const c = FLAG_TONE[flag];
  return (
    <View style={{ flexShrink: 0, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: c.bg, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.fg }} />
      <Text variant="caption" weight={700} color={c.fg} numberOfLines={1} style={{ fontSize: 12, lineHeight: 16 }}>{t(c.key)}</Text>
    </View>
  );
}

/** Four headline measurements with their trend. */
export function HealthGlance({ h, onPress = () => router.push('/patient/health'), compact }: { h: HealthSummary; onPress?: () => void; compact?: boolean }) {
  const t = useT();
  const { d, date } = useLang();
  const { size } = useLayout();
  const L = h.latest;
  const tiles: { key: string; icon: IconName; label: string; value: string; unit: string; flag?: Flag; spark?: number[]; when?: string }[] = [];
  if (L.BP_SYS && L.BP_DIA) tiles.push({ key: 'bp', icon: 'heart', label: t('health.bp'), value: `${fmt(L.BP_SYS.value)}/${fmt(L.BP_DIA.value)}`, unit: 'mmHg', flag: L.BP_SYS.flag === 'NORMAL' ? L.BP_DIA.flag : L.BP_SYS.flag, spark: h.series.BP_SYS?.map((p) => p.value), when: L.BP_SYS.takenAt });
  if (L.WEIGHT) tiles.push({ key: 'wt', icon: 'activity', label: t('health.weight'), value: fmt(L.WEIGHT.value, 1), unit: h.bmi ? `kg · BMI ${h.bmi}` : 'kg', flag: h.bmiFlag ?? undefined, spark: h.series.WEIGHT?.map((p) => p.value), when: L.WEIGHT.takenAt });
  if (L.HBA1C) tiles.push({ key: 'a1c', icon: 'flask', label: t('health.hba1c'), value: fmt(L.HBA1C.value, 1), unit: '%', flag: L.HBA1C.flag, spark: h.series.HBA1C?.map((p) => p.value), when: L.HBA1C.takenAt });
  if (L.GLUCOSE) tiles.push({ key: 'glu', icon: 'drop', label: t('health.glucose'), value: fmt(L.GLUCOSE.value), unit: 'mg/dL', flag: L.GLUCOSE.flag, spark: h.series.GLUCOSE?.map((p) => p.value), when: L.GLUCOSE.takenAt });
  if (!tiles.length) return null;
  if (compact) {
    // A list for the narrow right-hand column on PC.
    return (
      <View style={[surface(1), { paddingVertical: 4 }]}>
        {tiles.map((x, i) => (
          <PressableScale key={x.key} onPress={onPress} accessibilityRole="link" accessibilityLabel={`${x.label} ${x.value} ${x.unit}`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderTopWidth: i ? 1 : 0, borderColor: colors.border }}>
            <IconTile name={x.icon} size={36} soft hue={x.key === 'wt' ? 'teal' : undefined} />
            <View style={{ flex: 1, gap: 1 }}>
              <Text variant="caption" weight={600} color={colors.muted} numberOfLines={1}>{x.label}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
                <Text style={{ fontFamily: FONT.display[800], fontSize: 20, lineHeight: 26, color: colors.text }}>{d(x.value)}</Text>
                <Text variant="caption" color={colors.muted} numberOfLines={1} style={{ flexShrink: 1 }}>{d(x.unit)}</Text>
              </View>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 6 }}>
              {x.flag ? <FlagChip flag={x.flag} /> : null}
              {x.spark && x.spark.length > 1 ? <Sparkline values={x.spark} color={x.flag === 'HIGH' || x.flag === 'LOW' ? colors.emergency : colors.primary} width={56} /> : null}
            </View>
          </PressableScale>
        ))}
      </View>
    );
  }
  // On PC the tiles sit in the left column, so two per row keeps them roomy; the iPad layout is full width.
  const cols = size === 'tablet' ? 4 : 2;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {tiles.map((x) => (
        <PressableScale key={x.key} onPress={onPress} accessibilityRole="link" accessibilityLabel={`${x.label} ${x.value} ${x.unit}`}
          lift
          style={[surface(1), { flexBasis: `${100 / cols - 3}%`, flexGrow: 1, padding: 16, gap: 8 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <IconTile name={x.icon} size={34} soft hue={x.key === 'wt' ? 'teal' : undefined} />
            {x.flag ? <FlagChip flag={x.flag} /> : null}
          </View>
          <Text variant="smallStrong" color={colors.muted} numberOfLines={2}>{x.label}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <View>
              <Text variant="h1" style={{ fontFamily: FONT.display[800], fontSize: 30, lineHeight: 36 }}>{d(x.value)}</Text>
              <Text variant="caption" color={colors.muted}>{d(x.unit)}</Text>
            </View>
            {x.spark && x.spark.length > 1 ? <Sparkline values={x.spark} color={x.flag === 'HIGH' || x.flag === 'LOW' ? colors.emergency : colors.primary} width={size === 'phone' ? 56 : 64} /> : null}
          </View>
          {x.when ? <Text variant="caption" color={colors.muted}>{date(x.when)}</Text> : null}
        </PressableScale>
      ))}
    </View>
  );
}

/** Grid of every patient service, as icon tiles. */
export function ServiceGrid({ items }: { items: { key: string; icon: IconName; title: string; subtitle?: string; href: string; badge?: string }[] }) {
  const { size } = useLayout();
  const cols = size === 'phone' ? 2 : size === 'tablet' ? 3 : 3;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {items.map((it) => (
        <PressableScale key={it.key} onPress={() => router.push(it.href as never)} accessibilityRole="link" accessibilityLabel={it.subtitle ? `${it.title}. ${it.subtitle}` : it.title}
          lift
          style={[surface(1), { flexBasis: `${100 / cols - 3}%`, flexGrow: 1, minHeight: size === 'phone' ? 118 : 132, padding: 16, gap: 12 }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <IconTile name={it.icon} size={46} />
            {it.badge ? <Text variant="caption" weight={700} color={colors.white} style={{ backgroundColor: colors.emergency, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, overflow: 'hidden' }}>{it.badge}</Text> : null}
          </View>
          <View style={{ gap: 2 }}>
            <Text variant="bodyStrong">{it.title}</Text>
            {it.subtitle && size !== 'phone' ? <Text variant="caption" color={colors.muted} numberOfLines={2}>{it.subtitle}</Text> : null}
          </View>
        </PressableScale>
      ))}
    </View>
  );
}

/** The four things people come to the app for most, one tap each. */
export function QuickActions() {
  const t = useT();
  const { size } = useLayout();
  const phone = size === 'phone';
  const items: { key: string; icon: IconName; label: string; href: string }[] = [
    { key: 'book', icon: 'calendar', label: t('home.qaBook'), href: '/patient/book' },
    { key: 'rx', icon: 'pill', label: t('home.qaRepeat'), href: '/patient/prescriptions' },
    { key: 'lab', icon: 'flask', label: t('home.tileResults'), href: '/patient/record/labs' },
    { key: 'find', icon: 'search', label: t('portal.navFind'), href: '/patient/find' },
  ];
  return (
    <View accessibilityRole="list" style={[surface(1), { flexDirection: 'row', paddingVertical: phone ? 14 : 12, paddingHorizontal: phone ? 4 : 8 }]}>
      {items.map((it, i) => (
        <PressableScale key={it.key} onPress={() => router.push(it.href as never)} accessibilityRole="link" accessibilityLabel={it.label}
          style={{ flex: 1, flexDirection: phone ? 'column' : 'row', alignItems: 'center', justifyContent: phone ? 'flex-start' : 'center', gap: phone ? 8 : 12, paddingHorizontal: 6, paddingVertical: phone ? 0 : 6, borderStartWidth: !phone && i ? 1 : 0, borderColor: colors.border }}>
          <IconTile name={it.icon} size={phone ? 48 : 46} />
          <Text variant={phone ? 'caption' : 'smallStrong'} weight={phone ? 700 : undefined} align={phone ? 'center' : undefined} numberOfLines={2} style={phone ? { fontSize: 12.5, lineHeight: 16 } : { flexShrink: 1 }}>{it.label}</Text>
        </PressableScale>
      ))}
    </View>
  );
}

/** Emergency help in one compact red strip (phones): the whole strip opens SOS, the button calls 122. */
export function EmergencyStrip({ onCall }: { onCall: () => void }) {
  const t = useT();
  const { d } = useLang();
  return (
    <PressableScale onPress={() => router.push('/patient/sos')} accessibilityRole="button" accessibilityLabel={`${t('home.emergencyTitle')}. ${t('home.emergencyShort')}`}
      style={{ borderRadius: 20, overflow: 'hidden', boxShadow: '0 12px 28px rgba(227,35,44,0.28)' } as object}>
      <LinearGradient colors={['#B91C1C', '#E3232C', '#F05A28']} locations={[0, 0.6, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingStart: 14, paddingEnd: 12 }}>
        <View pointerEvents="none" style={{ position: 'absolute', width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.08)', top: -80, end: 40 }} />
        <View style={{ width: 46, height: 46, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="ambulance" color="#FFFFFF" size={24} />
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <Text variant="bodyStrong" color="#FFFFFF" style={{ fontSize: 17 }}>{t('home.emergencyTitle')}</Text>
          <Text variant="caption" color="rgba(255,255,255,0.9)" numberOfLines={2}>{d(t('home.emergencyShort'))}</Text>
        </View>
        <PressableScale onPress={onCall} accessibilityRole="button" accessibilityLabel={d(t('sos.call122'))}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 42, paddingHorizontal: 14, borderRadius: 21, backgroundColor: '#FFFFFF' }}>
          <Icon name="phone" color="#B91C1C" size={16} strokeWidth={2.4} />
          <Text variant="smallStrong" color="#B91C1C" style={{ fontSize: 16 }}>{d('122')}</Text>
        </PressableScale>
      </LinearGradient>
    </PressableScale>
  );
}

/** A calendar leaf: the day of the month big, the month under it. */
export function DateLeaf({ iso, size = 64, tone = 'green' }: { iso: string; size?: number; tone?: 'green' | 'grey' }) {
  const { lang, d } = useLang();
  const p = iraqDayParts(iso);
  const band = tone === 'green' ? colors.primary : colors.muted2;
  return (
    <View style={{ width: size, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border }} aria-hidden>
      <View style={{ backgroundColor: band, paddingVertical: 3, paddingHorizontal: 4 }}>
        <Text variant="caption" weight={700} color="#FFFFFF" align="center" numberOfLines={1} style={{ fontSize: 10.5, lineHeight: 14, letterSpacing: lang === 'en' ? 0.6 : 0 }}>{lang === 'en' ? dayName(p.weekday, lang, true).toUpperCase() : dayName(p.weekday, lang)}</Text>
      </View>
      <View style={{ alignItems: 'center', paddingTop: 2, paddingBottom: 6 }}>
        <Text style={{ fontFamily: FONT.display[800], fontSize: size * 0.42, lineHeight: size * 0.52, color: colors.text }}>{d(String(p.day))}</Text>
        <Text variant="caption" weight={600} color={colors.muted} numberOfLines={1} style={{ fontSize: 10.5, lineHeight: 13, paddingHorizontal: 3 }}>{monthName(p.month, lang)}</Text>
      </View>
    </View>
  );
}

/** "Today", "Tomorrow" or "In 5 days" for an appointment in the next fortnight. */
export function useCountdown() {
  const t = useT();
  const { d } = useLang();
  return (iso: string) => {
    const a = iraqDateKey(iso);
    const days = Math.round((Date.parse(a) - Date.parse(iraqDateKey(new Date()))) / 86400_000);
    if (days < 0 || days > 14) return null;
    return days === 0 ? t('home.today') : days === 1 ? t('home.tomorrow') : t('home.inDays', { n: d(String(days)) });
  };
}

/** The next appointment, as a calendar leaf with time, doctor and place. */
export function NextAppointment({ a }: { a: Appointment }) {
  const t = useT();
  const { tc, time } = useLang();
  const when = useCountdown()(a.start);
  const who = a.clinician ? tc(a.clinician) : tc(a.service);
  return (
    <View style={[surface(2), { padding: 18, gap: 14 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text variant="overline" color={colors.muted} style={{ flex: 1 }}>{t('home.nextAppointmentTitle')}</Text>
        {when ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: colors.primaryTint }}>
            <Icon name="clock" color={colors.primary} size={12} strokeWidth={2.5} />
            <Text variant="caption" weight={700} color={colors.primary}>{when}</Text>
          </View>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
        <DateLeaf iso={a.start} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="h2" style={{ fontSize: 22, lineHeight: 28 }}>{time(a.start)}</Text>
          <Text variant="bodyStrong" numberOfLines={1}>{a.reason ? `${tc(a.service)} · ${who}` : who}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Icon name="pin" color={colors.muted} size={13} />
            <Text variant="small" color={colors.muted} numberOfLines={1} style={{ flex: 1 }}>{tc(`${a.facility.name}, ${a.facility.city}`)}</Text>
          </View>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
        <Button title={t('home.manage')} small onPress={() => router.navigate('/patient/appointments')} />
        <Button title={t('home.directions')} small kind="secondary" icon={<Icon name="pin" color={colors.primary} size={15} />} />
      </View>
    </View>
  );
}
