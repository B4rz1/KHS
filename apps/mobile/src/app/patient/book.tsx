import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { iraqDateKey, iraqDayParts, dayName } from '@khs/i18n';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { useInvalidate, useSubscription, type Appointment, type Facility } from '@/lib/queries';
import { Button, Card, colors, FadeUp, Field, Icon, Loading, Screen, Text } from '@/ui';
import { Choice, Tick } from '@/features/controls';
import { AppointmentWhen } from '@/features/appointment';

const SERVICES = [
  { code: 'GENERAL', label: 'General doctor', note: 'Check-ups and new health problems' },
  { code: 'SPECIALIST', label: 'Specialist', note: 'Heart, bones, skin, women’s health, children and more' },
  { code: 'LAB_TEST', label: 'Lab test', note: 'Blood, urine and other tests' },
  { code: 'IMAGING', label: 'Imaging', note: 'X-ray, ultrasound, CT or MRI' },
  { code: 'VIDEO', label: 'Video consultation', note: 'Talk to a doctor from home', privateOnly: true },
] as const;

interface Slot { id: string; start: string; end: string; feeIQD: number | null; clinician: string | null }

/** Book at any public or private hospital or clinic: place, service, time, then check and pay. */
export default function Book() {
  const t = useT();
  const { tc, iqd, lang, d, time, dateTime } = useLang();
  const invalidate = useInvalidate();
  const [step, setStep] = useState(1);
  const [sector, setSector] = useState<'PUBLIC' | 'PRIVATE'>('PUBLIC');
  const [type, setType] = useState<'all' | 'hospitals' | 'clinics'>('all');
  const [q, setQ] = useState('');
  const [facility, setFacility] = useState<Facility | null>(null);
  const [service, setService] = useState<string | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [reason, setReason] = useState('');
  const [share, setShare] = useState(true);
  const [pay, setPay] = useState<'CARD' | 'AT_RECEPTION'>('AT_RECEPTION');
  const [cardId, setCardId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [booked, setBooked] = useState<Appointment | null>(null);

  const facilities = useQuery({
    queryKey: ['facilities', sector, type, q],
    queryFn: () => api<Facility[]>(`/facilities?sector=${sector}${type !== 'all' ? `&type=${type}` : ''}${q ? `&q=${encodeURIComponent(q)}` : ''}`),
  });
  const slots = useQuery({
    queryKey: ['slots', facility?.id, service],
    enabled: !!facility && !!service,
    queryFn: () => api<{ slots: Slot[] }>(`/facilities/${facility!.id}/slots?service=${service}`),
  });
  const sub = useSubscription();
  const cards = sub.data?.cards ?? [];

  const days = useMemo(() => {
    const map = new Map<string, Slot[]>();
    for (const s of slots.data?.slots ?? []) {
      const k = iraqDateKey(s.start);
      map.set(k, [...(map.get(k) ?? []), s]);
    }
    return [...map.entries()].slice(0, 7);
  }, [slots.data]);
  const activeDay = day ?? days[0]?.[0] ?? null;
  const fee = slot?.feeIQD ?? null;

  const back = () => (step > 1 && !booked ? setStep(step - 1) : router.back());
  const book = async () => {
    if (!slot) return;
    setBusy(true);
    setError(null);
    try {
      const a = await api<Appointment>('/appointments', { method: 'POST', body: { slotId: slot.id, reason: reason || undefined, shareRecord: share, paymentMethod: pay, cardId: pay === 'CARD' ? cardId ?? cards[0]?.id : undefined } });
      setBooked(a);
      await invalidate('appointments', 'slots');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };

  if (booked) {
    return (
      <Screen>
        <FadeUp style={{ alignItems: 'center', gap: 14, marginTop: 40 }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" color={colors.primary} size={38} strokeWidth={3} />
          </View>
          <Text variant="h1" align="center">{t('appointments.booked')}</Text>
        </FadeUp>
        <Card><AppointmentWhen a={booked} /></Card>
        <Button title={t('appointments.seeMine')} full onPress={() => router.replace('/patient/appointments')} />
      </Screen>
    );
  }

  return (
    <Screen back={back} title={t('appointments.book')} subtitle={t('appointments.step', { n: step })}>
      {step === 1 && (
        <FadeUp style={{ gap: 12 }}>
          <Text variant="h3">{t('appointments.whereTo')}</Text>
          <Segment options={[['PUBLIC', t('common.public')], ['PRIVATE', t('common.private')]]} value={sector} onChange={(v) => { setSector(v as 'PUBLIC'); setFacility(null); }} />
          <Segment options={[['all', t('common.all')], ['hospitals', t('common.hospitals')], ['clinics', t('common.clinics')]]} value={type} onChange={(v) => setType(v as 'all')} />
          <Field label={t('appointments.search')} value={q} onChangeText={setQ} placeholder={t('appointments.search')} />
          <Text variant="small" color={colors.muted}>{tc(sector === 'PUBLIC' ? 'Public hospitals and clinics charge the government rate.' : 'Private hospitals and clinics set their own fees. You see the fee before you book.')}</Text>
          {facilities.isLoading ? <Loading /> : null}
          {facilities.data?.map((f) => (
            <Choice key={f.id} selected={facility?.id === f.id} onPress={() => setFacility(f)} title={tc(f.name)} subtitle={tc(`${f.typeLabel} · ${f.city}`)} icon={f.kind === 'HOSPITAL' ? 'medkit' : 'stethoscope'} />
          ))}
          <Button title={t('common.continue')} onPress={() => setStep(2)} disabled={!facility} full />
        </FadeUp>
      )}
      {step === 2 && (
        <FadeUp style={{ gap: 12 }}>
          <Text variant="h3">{t('appointments.whatNeed')}</Text>
          {SERVICES.filter((s) => !('privateOnly' in s) || facility?.sector === 'PRIVATE').map((s) => (
            <Choice key={s.code} selected={service === s.code} onPress={() => { setService(s.code); setSlot(null); setDay(null); }} title={tc(s.label)} subtitle={tc(s.note)} />
          ))}
          <Button title={t('common.continue')} onPress={() => setStep(3)} disabled={!service} full />
        </FadeUp>
      )}
      {step === 3 && (
        <FadeUp style={{ gap: 12 }}>
          <Text variant="h3">{t('appointments.chooseTime')}</Text>
          {slots.isLoading ? <Loading /> : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {days.map(([k, list]) => {
              const p = iraqDayParts(list[0]!.start);
              const on = k === activeDay;
              return (
                <Pressable key={k} onPress={() => { setDay(k); setSlot(null); }} accessibilityRole="button" accessibilityState={{ selected: on }}
                  style={{ width: 64, paddingVertical: 10, borderRadius: 16, alignItems: 'center', borderWidth: 1.5, borderColor: on ? colors.primary : colors.border, backgroundColor: on ? colors.primary : colors.white }}>
                  <Text variant="caption" color={on ? colors.white : colors.muted} align="center">{dayName(p.weekday, lang, true)}</Text>
                  <Text variant="h3" color={on ? colors.white : colors.text} align="center">{d(p.day)}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
          {days.length === 0 && slots.isSuccess ? <Text color={colors.muted}>{t('appointments.noSlots')}</Text> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {days.find(([k]) => k === activeDay)?.[1].map((s) => {
              const on = slot?.id === s.id;
              return (
                <Pressable key={s.id} onPress={() => setSlot(s)} accessibilityRole="button" accessibilityState={{ selected: on }}
                  style={{ minWidth: 84, minHeight: 44, paddingHorizontal: 12, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: on ? colors.primary : colors.border, backgroundColor: on ? colors.primaryTint : colors.white }}>
                  <Text variant="bodyStrong" color={on ? colors.primaryDeeper : colors.text} align="center">{time(s.start)}</Text>
                </Pressable>
              );
            })}
          </View>
          <Button title={t('common.continue')} onPress={() => setStep(4)} disabled={!slot} full />
        </FadeUp>
      )}
      {step === 4 && slot && facility && (
        <FadeUp style={{ gap: 12 }}>
          <Text variant="h3">{t('appointments.check')}</Text>
          <Card style={{ gap: 10 }}>
            <Line label={t('appointments.appointment')} value={tc(SERVICES.find((s) => s.code === service)?.label) + (slot.clinician ? ` · ${tc(slot.clinician)}` : '')} />
            <Line label={t('appointments.when')} value={dateTime(slot.start)} />
            <Line label={t('appointments.where')} value={tc(`${facility.name}, ${facility.city}`)} />
            <Line label={t('appointments.fee')} value={fee ? iqd(fee) : t('appointments.freeService')} />
          </Card>
          <Text variant="smallStrong" color={colors.textSoft}>{t('appointments.reason')}</Text>
          <TextInput value={reason} onChangeText={setReason} placeholder={t('appointments.reasonPlaceholder')} multiline style={{ minHeight: 80, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.white, padding: 12, fontSize: 16, textAlignVertical: 'top' }} />
          <Tick checked={share} onChange={setShare} label={t('appointments.share')} />
          {fee ? (
            <>
              <Text variant="h3">{t('appointments.howPay')}</Text>
              <Choice selected={pay === 'CARD'} onPress={() => setPay('CARD')} title={t('appointments.payCard')} subtitle={t('appointments.payCardSub')} icon="card" />
              {pay === 'CARD' ? (
                <View style={{ gap: 8, paddingStart: 12 }}>
                  {cards.map((c) => (
                    <Choice key={c.id} selected={(cardId ?? cards[0]?.id) === c.id} onPress={() => setCardId(c.id)} title={`${c.brand === 'visa' ? 'Visa' : 'Mastercard'} •••• ${c.last4}`} subtitle={tc(`Expires ${String(c.expMonth).padStart(2, '0')}/${String(c.expYear).slice(2)}`)} />
                  ))}
                  <Button title={t('appointments.addCard')} kind="ghost" small />
                  <Text variant="small" color={colors.muted}>{t('appointments.cardNote')}</Text>
                </View>
              ) : null}
              <Choice selected={pay === 'AT_RECEPTION'} onPress={() => setPay('AT_RECEPTION')} title={t('appointments.payReception')} subtitle={t('appointments.payReceptionSub')} icon="medkit" />
            </>
          ) : null}
          {error ? <Text color={colors.emergency}>{error}</Text> : null}
          <Button title={fee && pay === 'CARD' ? t('appointments.payAndBook', { fee: fee.toLocaleString('en-US') }) : t('appointments.bookButton')} onPress={() => void book()} loading={busy} full />
        </FadeUp>
      )}
    </Screen>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 2 }}>
      <Text variant="caption" color={colors.muted}>{label}</Text>
      <Text variant="bodyStrong">{value}</Text>
    </View>
  );
}

export function Segment({ options, value, onChange }: { options: [string, string][]; value: string; onChange: (v: string) => void }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: '#E6ECE8', borderRadius: 14, padding: 4, gap: 4 }}>
      {options.map(([k, label]) => {
        const on = value === k;
        return (
          <Pressable key={k} onPress={() => onChange(k)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={{ flex: 1, minHeight: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.white : 'transparent' }}>
            <Text variant="smallStrong" color={on ? colors.primary : colors.muted} align="center">{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
