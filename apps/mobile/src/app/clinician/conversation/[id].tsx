import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';
import { api } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { colors, Icon, Loading, Screen, Text } from '@/ui';

interface Thread { id: string; facility: string | null; patient: { id: string; fullName: string }; messages: { id: string; fromPatient: boolean; body: string; sentAt: string; staff: string | null }[] }

export default function ClinicianConversation() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const { tc, dateTime } = useLang();
  const q = useQuery({ queryKey: ['clinician', 'thread', id], queryFn: () => api<Thread>(`/clinician/conversations/${id}`), refetchInterval: 15_000 });
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const send = async () => {
    const body = text.trim();
    if (!body) return;
    setBusy(true);
    try {
      await api(`/clinician/conversations/${id}/messages`, { method: 'POST', body: { body } });
      setText('');
      await q.refetch();
    } finally {
      setBusy(false);
    }
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen back title={q.data ? tc(q.data.patient.fullName) : ''} subtitle={q.data?.facility ? t('messages.sentAs', { facility: tc(q.data.facility) }) : undefined} scroll={false}>
        <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ gap: 10, paddingVertical: 8 }} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}>
          {q.isLoading ? <Loading /> : null}
          {q.data?.messages.map((m) => (
            <View key={m.id} style={{ alignSelf: m.fromPatient ? 'flex-start' : 'flex-end', maxWidth: '82%', gap: 2 }}>
              <View style={{ padding: 12, borderRadius: 16, backgroundColor: m.fromPatient ? colors.white : colors.primary, borderWidth: m.fromPatient ? 1 : 0, borderColor: colors.border }}>
                <Text color={m.fromPatient ? colors.text : colors.white}>{tc(m.body)}</Text>
              </View>
              <Text variant="caption" color={colors.muted} align={m.fromPatient ? 'left' : 'right'}>{dateTime(m.sentAt)}{m.staff ? ` · ${tc(m.staff)}` : ''}</Text>
            </View>
          ))}
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
          <TextInput value={text} onChangeText={setText} placeholder={t('messages.write')} multiline accessibilityLabel={t('messages.write')}
            style={{ flex: 1, minHeight: 48, maxHeight: 140, borderRadius: 24, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.white, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16 }} />
          <Pressable onPress={() => void send()} disabled={busy || !text.trim()} accessibilityRole="button" accessibilityLabel={t('common.send')}
            style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: text.trim() ? colors.primary : colors.borderStrong, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="send" color={colors.white} size={20} />
          </Pressable>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
