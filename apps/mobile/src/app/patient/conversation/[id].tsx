import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';
import { api } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { useInvalidate } from '@/lib/queries';
import { colors, Icon, Loading, Screen, Text } from '@/ui';

interface Thread { id: string; name: string; canReply: boolean; messages: { id: string; mine: boolean; body: string; sentAt: string }[] }

export default function Conversation() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const { tc, dateTime } = useLang();
  const invalidate = useInvalidate();
  const q = useQuery({ queryKey: ['thread', id], queryFn: () => api<Thread>(`/conversations/${id}`), refetchInterval: 15_000 });
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  useEffect(() => { void invalidate('conversations'); }, [q.data?.messages.length]);

  const send = async () => {
    const body = text.trim();
    if (!body) return;
    setBusy(true);
    try {
      await api(`/conversations/${id}/messages`, { method: 'POST', body: { body } });
      setText('');
      await q.refetch();
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen back title={q.data ? tc(q.data.name) : ''} scroll={false}>
        <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ gap: 10, paddingVertical: 8 }} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}>
          {q.isLoading ? <Loading /> : null}
          {q.data?.messages.map((m) => (
            <View key={m.id} style={{ alignSelf: m.mine ? 'flex-end' : 'flex-start', maxWidth: '82%', gap: 2 }}>
              <View style={{ padding: 12, borderRadius: 16, backgroundColor: m.mine ? colors.primary : colors.white, borderWidth: m.mine ? 0 : 1, borderColor: colors.border }}>
                <Text color={m.mine ? colors.white : colors.text}>{m.mine ? m.body : tc(m.body)}</Text>
              </View>
              <Text variant="caption" color={colors.muted} align={m.mine ? 'right' : 'left'}>{dateTime(m.sentAt)}</Text>
            </View>
          ))}
        </ScrollView>
        {q.data?.canReply === false ? (
          <Text variant="small" color={colors.muted} align="center">{t('messages.cannotReply')}</Text>
        ) : (
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
            <TextInput value={text} onChangeText={setText} placeholder={t('messages.write')} multiline accessibilityLabel={t('messages.write')}
              style={{ flex: 1, minHeight: 48, maxHeight: 140, borderRadius: 24, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.white, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16 }} />
            <Pressable onPress={() => void send()} disabled={busy || !text.trim()} accessibilityRole="button" accessibilityLabel={t('common.send')}
              style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: text.trim() ? colors.primary : colors.borderStrong, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="send" color={colors.white} size={20} />
            </Pressable>
          </View>
        )}
        <Text variant="caption" color={colors.muted} align="center">{t('messages.notEmergency')}</Text>
      </Screen>
    </KeyboardAvoidingView>
  );
}
