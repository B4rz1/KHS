import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { View } from 'react-native';
import { useLang, useT } from '@/lib/i18n';
import { Avatar, Card, colors, ErrorView, Loading, PressableScale, Screen, Text } from '@/ui';
import { initialsOf } from '@/features/names';
import { clinicianInbox } from '@/features/clinician';

/** The facility's shared inbox. Replies are sent in the facility's name. */
export default function Inbox() {
  const t = useT();
  const { tc, date, d } = useLang();
  const q = useQuery(clinicianInbox);
  return (
    <Screen title={t('clinician.tabMessages')} subtitle={t('clinician.inboxNote')} refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
      {q.data?.length === 0 ? <Text color={colors.muted}>{t('messages.empty')}</Text> : null}
      {q.data?.map((c) => (
        <PressableScale key={c.id} onPress={() => router.push(`/clinician/conversation/${c.id}`)} accessibilityRole="button">
          <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Avatar initials={initialsOf(tc(c.patient.fullName))} bg={colors.primaryTint} fg={colors.primaryDeeper} />
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <Text variant="bodyStrong" style={{ flex: 1 }}>{tc(c.patient.fullName)}</Text>
                {c.last ? <Text variant="caption" color={colors.muted}>{date(c.last.sentAt)}</Text> : null}
              </View>
              {c.facility ? <Text variant="caption" color={colors.muted}>{tc(c.facility)}</Text> : null}
              {c.last ? <Text variant="small" color={c.unread ? colors.text : colors.muted} weight={c.unread ? 600 : 400} numberOfLines={1}>{tc(c.last.body)}</Text> : null}
            </View>
            {c.unread ? (
              <View style={{ minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.emergency, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
                <Text variant="caption" weight={700} color={colors.white}>{d(String(c.unread))}</Text>
              </View>
            ) : null}
          </Card>
        </PressableScale>
      ))}
    </Screen>
  );
}
