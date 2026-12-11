import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { iraqDateKey, iraqDayParts, dayName } from '@khs/i18n';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { Button, Card, colors, Field, Loading, Screen, SectionTitle, Text } from '@/ui';

interface Slot { id: string; start: string; end: string; status: 'OPEN' | 'BLOCKED' | 'BOOKED'; mode: string }
const STYLE = {
  OPEN: { bg: colors.okBg, fg: colors.okFg, border: colors.primary },
  BLOCKED: { bg: colors.neutralBg, fg: colors.muted, border: colors.border },
  BOOKED: { bg: colors.infoBg, fg: colors.infoFg, border: colors.infoFg },
};

/** Next five working days. Tap a time to open or block it; booked times are fixed. */
export default function Availability() {
  const t = useT();
  const { lang, d, time } = useLang();
  const q = useQuery({ queryKey: ['clinician', 'availability'], queryFn: () => api<{ days: string[]; slots: Slot[] }>('/clinician/availability') });
  const [day, setDay] = useState(0);
  const [form, setForm] = useState({ from: '13:00', to: '15:00' });
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const days = q.data?.days ?? [];
  const key = days[day] ? iraqDateKey(days[day]!) : null;
  const slots = (q.data?.slots ?? []).filter((s) => iraqDateKey(s.start) === key);

  const toggle = async (s: Slot) => {
    if (s.status === 'BOOKED') return;
    await api(`/clinician/availability/${s.id}/toggle`, { method: 'POST' }).catch(() => undefined);
    await q.refetch();
  };
  const addSession = async () => {
    if (!key) return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await api<{ created: number }>('/clinician/availability/sessions', { method: 'POST', body: { date: key, from: form.from, to: form.to } });
      setMsg(t('clinician.sessionAdded', { count: r.created }));
      await q.refetch();
    } catch (e) {
      setMsg(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title={t('clinician.availability')} subtitle={t('clinician.availabilityNote')}>
      {q.isLoading ? <Loading /> : null}
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {days.map((iso, i) => {
          const p = iraqDayParts(iso);
          const on = i === day;
          return (
            <Pressable key={iso} onPress={() => setDay(i)} accessibilityRole="tab" accessibilityState={{ selected: on }}
              style={{ flex: 1, paddingVertical: 8, borderRadius: 14, alignItems: 'center', backgroundColor: on ? colors.primary : colors.white, borderWidth: 1.5, borderColor: on ? colors.primary : colors.border }}>
              <Text variant="caption" color={on ? colors.white : colors.muted} align="center">{dayName(p.weekday, lang, true)}</Text>
              <Text variant="title" color={on ? colors.white : colors.text} align="center">{d(p.day)}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
        {(['OPEN', 'BLOCKED', 'BOOKED'] as const).map((k) => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: STYLE[k].bg, borderWidth: 1.5, borderColor: STYLE[k].border }} />
            <Text variant="caption" color={colors.muted}>{t(`clinician.${k.toLowerCase()}`)}</Text>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {slots.map((s) => {
          const st = STYLE[s.status];
          return (
            <Pressable key={s.id} onPress={() => void toggle(s)} disabled={s.status === 'BOOKED'} accessibilityRole="button" accessibilityLabel={`${time(s.start)} ${t(`clinician.${s.status.toLowerCase()}`)}`}
              style={{ minWidth: 80, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: st.bg, borderWidth: 1.5, borderColor: st.border, paddingHorizontal: 10 }}>
              <Text variant="bodyStrong" color={st.fg}>{time(s.start)}</Text>
            </Pressable>
          );
        })}
      </View>
      {slots.length === 0 && q.isSuccess ? <Text color={colors.muted}>{t('appointments.noSlots')}</Text> : null}
      <SectionTitle>{t('clinician.addSession')}</SectionTitle>
      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field label={t('clinician.from')} value={form.from} onChangeText={(v) => setForm({ ...form, from: v })} placeholder="13:00" /></View>
          <View style={{ flex: 1 }}><Field label={t('clinician.to')} value={form.to} onChangeText={(v) => setForm({ ...form, to: v })} placeholder="15:00" /></View>
        </View>
        {msg ? <Text variant="small" color={colors.primary}>{msg}</Text> : null}
        <Button title={t('clinician.addSession')} kind="secondary" loading={busy} onPress={() => void addSession()} />
      </Card>
    </Screen>
  );
}
