import { router } from 'expo-router';
import { View } from 'react-native';
import { useLang, useT } from '@/lib/i18n';
import { useConversations } from '@/lib/queries';
import { Avatar, Card, colors, ErrorView, FadeUp, Icon, Loading, PressableScale, Screen, Text } from '@/ui';
import { initialsOf } from '@/features/names';

/** Conversations with hospitals, clinics and pharmacies. Patients message places, not individual doctors. */
export default function Messages() {
  const t = useT();
  const { tc, time, date, d } = useLang();
  const q = useConversations();
  const when = (iso: string) => {
    const dt = new Date(iso);
    return Date.now() - dt.getTime() < 20 * 3600_000 ? time(iso) : date(iso);
  };
  return (
    <Screen title={t('messages.title')} subtitle={t('messages.sub')} refreshing={q.isRefetching} onRefresh={() => void q.refetch()}>
      <View style={{ flexDirection: 'row', gap: 10, padding: 12, borderRadius: 14, backgroundColor: colors.badBg, alignItems: 'center' }}>
        <Icon name="alert" color={colors.emergency} size={20} />
        <Text variant="small" color={colors.badFg} style={{ flex: 1 }}>{t('messages.notEmergency')}</Text>
      </View>
      {q.isLoading ? <Loading /> : q.isError ? <ErrorView onRetry={() => void q.refetch()} /> : null}
      {q.data?.length === 0 ? <Text color={colors.muted}>{t('messages.empty')}</Text> : null}
      {q.data?.map((c, i) => (
        <FadeUp key={c.id} index={i}>
          <PressableScale onPress={() => router.push(`/patient/conversation/${c.id}`)} accessibilityRole="button" accessibilityLabel={tc(c.name)}>
            <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Avatar initials={initialsOf(tc(c.name))} bg={colors.primaryTint} fg={colors.primaryDeeper} />
              <View style={{ flex: 1, gap: 2 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <Text variant="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>{tc(c.name)}</Text>
                  {c.last ? <Text variant="caption" color={colors.muted}>{when(c.last.sentAt)}</Text> : null}
                </View>
                <Text variant="caption" color={colors.muted}>{tc(c.role)}</Text>
                {c.last ? <Text variant="small" color={c.unread ? colors.text : colors.muted} weight={c.unread ? 600 : 400} numberOfLines={1}>{tc(c.last.body)}</Text> : null}
              </View>
              {c.unread ? (
                <View style={{ minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.emergency, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
                  <Text variant="caption" weight={700} color={colors.white}>{d(String(c.unread))}</Text>
                </View>
              ) : null}
            </Card>
          </PressableScale>
        </FadeUp>
      ))}
    </Screen>
  );
}
