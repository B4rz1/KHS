import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { useInvalidate, useSubscription } from '@/lib/queries';
import { Button, Card, Chip, colors, ErrorView, Icon, Loading, Screen, SectionTitle, Text } from '@/ui';
import { Choice } from '@/features/controls';
import { PlanPicker } from '@/features/pickers';

/** Subscription: 500 IQD a month or 5,000 IQD a year. Payments are mocked until a real gateway is chosen. */
export default function Subscription() {
  const t = useT();
  const { date, iqd, tc } = useLang();
  const q = useSubscription();
  const invalidate = useInvalidate();
  const sub = q.data?.subscription;
  const [plan, setPlan] = useState<'MONTHLY' | 'YEARLY'>('MONTHLY');
  const [cardId, setCardId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (sub) setPlan(sub.plan); }, [sub?.plan]);
  const cards = q.data?.cards ?? [];

  const change = async () => {
    setBusy(true);
    setError(null);
    try {
      await api('/subscription/plan', { method: 'POST', body: { plan, cardId: cardId ?? cards[0]?.id } });
      await invalidate('subscription');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen back title={t('subscription.title')}>
      {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
      {sub ? (
        <Card style={{ gap: 6, backgroundColor: colors.primary }}>
          <Text variant="overline" color="rgba(255,255,255,.8)">{t('subscription.yourPlan')}</Text>
          <Text variant="h2" color={colors.white}>{sub.plan === 'YEARLY' ? t('subscription.yearlyPlan') : t('subscription.monthlyPlan')}</Text>
          <Text color={colors.white}>
            {t(sub.status === 'ACTIVE' ? 'subscription.active' : 'subscription.inactive')} · {t('subscription.renews', { date: date(sub.renewsOn) })}
          </Text>
        </Card>
      ) : null}
      <SectionTitle>{t('subscription.choose')}</SectionTitle>
      <PlanPicker plan={plan} onChange={setPlan} />
      <Text variant="small" color={colors.muted}>{t('subscription.children')}</Text>
      {sub && plan !== sub.plan ? (
        <>
          <SectionTitle>{t('subscription.payWith')}</SectionTitle>
          {cards.map((c) => (
            <Choice key={c.id} selected={(cardId ?? cards[0]?.id) === c.id} onPress={() => setCardId(c.id)} title={`${c.brand === 'visa' ? 'Visa' : 'Mastercard'} •••• ${c.last4}`} icon="card" />
          ))}
          {error ? <Text color={colors.emergency}>{error}</Text> : null}
          <Button title={plan === 'YEARLY' ? t('subscription.switchYearly') : t('subscription.switchMonthly')} loading={busy} onPress={() => void change()} full />
        </>
      ) : (
        <Text variant="smallStrong" color={colors.primary}>{t('subscription.current')}</Text>
      )}
      <View style={{ flexDirection: 'row', gap: 10, padding: 12, borderRadius: 14, backgroundColor: colors.okBg }}>
        <Icon name="shield" color={colors.primary} size={20} />
        <Text variant="small" color={colors.okFg} style={{ flex: 1 }}>{t('subscription.sosFree')}</Text>
      </View>
      <SectionTitle>{t('subscription.history')}</SectionTitle>
      {q.data?.history.map((h) => (
        <Card key={h.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">{iqd(h.amountIQD)}</Text>
            <Text variant="small" color={colors.muted}>{h.paidAt ? date(h.paidAt) : ''}{h.cardLast4 ? ` · ${tc(h.cardBrand === 'visa' ? 'Visa' : 'Mastercard')} •••• ${h.cardLast4}` : ''}</Text>
          </View>
          <Chip label={t('subscription.paid')} tone="OK" />
        </Card>
      ))}
    </Screen>
  );
}
