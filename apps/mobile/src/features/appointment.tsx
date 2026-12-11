import { View } from 'react-native';
import { useLang, useT } from '@/lib/i18n';
import type { Appointment } from '@/lib/queries';
import { colors, Text } from '@/ui';

/** When, with whom and where, in the chosen language. */
export function AppointmentWhen({ a, big }: { a: Appointment; big?: boolean }) {
  const { tc, dateTime } = useLang();
  const t = useT();
  const who = a.clinician ? tc(a.clinician) : tc(a.service);
  return (
    <View style={{ gap: 4 }}>
      <Text variant={big ? 'h2' : 'title'}>{dateTime(a.start)}</Text>
      <Text color={colors.textSoft}>{a.reason ? `${tc(a.service)} · ${who}` : who}</Text>
      <Text color={colors.muted2}>{tc(`${a.facility.name}, ${a.facility.city}`)}</Text>
      {a.paid ? <Text variant="small" color={colors.primary}>{t('appointments.paidByCard')}</Text> : null}
    </View>
  );
}
