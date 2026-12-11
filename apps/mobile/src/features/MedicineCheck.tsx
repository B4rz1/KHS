import { useState } from 'react';
import { View } from 'react-native';
import { api, ApiError } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { Button, Card, colors, Field, Icon, Notice, SummaryList, Text } from '@/ui';

interface Verdict {
  verdict: 'OK' | 'REGISTERED' | 'NOT_REGISTERED' | 'UNKNOWN_BATCH' | 'RECALLED' | 'SUSPENDED' | 'EXPIRED' | 'QC_FAILED';
  message: string;
  medicine?: { registrationNo: string; genericName: string; brandName: string; form: string; strength: string; manufacturer: string; country: string; officialPriceIQD: number | null; controlled: boolean; essential: boolean };
  batch?: { batchNo: string; expiresOn: string };
}

/**
 * Check a medicine pack against the Kurdistan medicine register (KMCA): registered, batch released,
 * not recalled, in date, and the official price. Protects patients from counterfeit and smuggled medicine.
 */
export function MedicineCheck() {
  const t = useT();
  const { tc, d, date } = useLang();
  const [reg, setReg] = useState('');
  const [batch, setBatch] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [v, setV] = useState<Verdict | null>(null);
  const check = async () => {
    setBusy(true);
    setError(null);
    setV(null);
    try {
      setV(await api<Verdict>(`/medicines/verify?registration=${encodeURIComponent(reg.trim())}&batch=${encodeURIComponent(batch.trim())}`));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t('common.error'));
    } finally {
      setBusy(false);
    }
  };
  const good = v?.verdict === 'OK' || v?.verdict === 'REGISTERED';
  return (
    <View style={{ gap: 16 }}>
      <Text color={colors.textSoft}>{t('medcheck.intro')}</Text>
      <Card style={{ gap: 14 }}>
        <Field label={t('medcheck.registration')} hint={t('medcheck.registrationHint')} value={reg} onChangeText={setReg} autoCapitalize="characters" placeholder="KMCA-1113" />
        <Field label={t('medcheck.batch')} hint={t('medcheck.batchHint')} value={batch} onChangeText={setBatch} autoCapitalize="characters" placeholder="B1113A" />
        {error ? <Text color={colors.emergency}>{error}</Text> : null}
        <Button title={t('medcheck.check')} loading={busy} disabled={reg.trim().length < 4} onPress={() => void check()} icon={<Icon name="shield" color={colors.white} size={18} />} />
      </Card>
      {v ? (
        <View style={{ gap: 12 }} accessibilityLiveRegion="polite">
          <View style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start', padding: 20, borderRadius: 20, backgroundColor: good ? colors.primary : colors.emergency }}>
            <Icon name={good ? 'check' : 'alert'} color={colors.white} size={30} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text variant="h2" color={colors.white}>{t(`medcheck.v${v.verdict}`)}</Text>
              <Text color={colors.white}>{tc(v.message)}</Text>
            </View>
          </View>
          {v.medicine ? (
            <Card style={{ gap: 4, paddingVertical: 8 }}>
              <SummaryList rows={[
                { label: t('medcheck.medicine'), value: `${tc(v.medicine.genericName)} ${v.medicine.strength} (${v.medicine.brandName})`, strong: true },
                { label: t('medcheck.form'), value: tc(v.medicine.form) },
                { label: t('medcheck.maker'), value: `${v.medicine.manufacturer}, ${tc(v.medicine.country)}` },
                { label: t('medcheck.registration'), value: v.medicine.registrationNo },
                ...(v.batch ? [{ label: t('medcheck.batch'), value: v.batch.batchNo }, { label: t('medcheck.expires'), value: date(`${v.batch.expiresOn}T00:00:00.000Z`) }] : []),
                ...(v.medicine.officialPriceIQD ? [{ label: t('medcheck.price'), value: `${d(v.medicine.officialPriceIQD.toLocaleString('en'))} ${t('medcheck.iqd')}`, strong: true }] : []),
                ...(v.medicine.essential ? [{ label: t('medcheck.essential'), value: t('medcheck.essentialText') }] : []),
                ...(v.medicine.controlled ? [{ label: t('medcheck.controlled'), value: t('medcheck.controlledText'), color: colors.emergency }] : []),
              ]} />
            </Card>
          ) : null}
          {v.medicine?.officialPriceIQD ? <Notice tone="info">{t('medcheck.priceNote')}</Notice> : null}
        </View>
      ) : null}
    </View>
  );
}
