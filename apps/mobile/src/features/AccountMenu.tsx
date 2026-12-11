import { router } from 'expo-router';
import { Alert, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLang, useT } from '@/lib/i18n';
import { useFamily } from '@/lib/queries';
import { useSession } from '@/lib/session';
import { Avatar, colors, Icon, shadow, Text, type IconName } from '@/ui';
import { initialsOf, personName } from './names';

const CHILD_COLORS = ['#C2185B', '#E07A00', '#5E35B1', '#00897B'];

/** The BL menu: family, profile, language, subscription, privacy, sign out. Tap outside to close. */
export function AccountMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const { lang, tc, d, rtl } = useLang();
  const insets = useSafeAreaInsets();
  const { actingFor, setActingFor, signOut } = useSession();
  const family = useFamily();
  const me = family.data?.me;

  const go = (path: string) => {
    onClose();
    router.push(path as never);
  };
  const item = (icon: IconName, label: string, onPress: () => void, danger?: boolean) => (
    <Pressable onPress={onPress} accessibilityRole="menuitem" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 16 }}>
      <Icon name={icon} color={danger ? colors.emergency : colors.primary} size={20} />
      <Text variant="bodyStrong" color={danger ? colors.emergency : colors.text}>{label}</Text>
    </Pressable>
  );
  const addChild = () => {
    const msg = t('menu.addChildNote');
    if (Platform.OS === 'web') globalThis.alert?.(msg);
    else Alert.alert(t('menu.addChild'), msg);
  };

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(10,30,20,.25)' }} onPress={onClose} accessibilityLabel={tc('Close menu')}>
        <Pressable onPress={(e) => e.stopPropagation()} style={[{ position: 'absolute', top: insets.top + 72, [rtl ? 'left' : 'right']: 16, width: 300, maxHeight: '80%', backgroundColor: colors.white, borderRadius: 20, overflow: 'hidden' }, shadow(3)]}>
          <ScrollView>
            {me ? (
              <View style={{ padding: 16, flexDirection: 'row', gap: 12, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.border2 }}>
                <Avatar initials={initialsOf(personName(me, lang, tc))} gradient={[colors.headerFrom, colors.headerTo]} />
                <View style={{ flex: 1 }}>
                  <Text variant="bodyStrong">{personName(me, lang, tc)}</Text>
                  <Text variant="small" color={colors.muted}>{t('home.khsNumber')} {me.khsId}</Text>
                </View>
              </View>
            ) : null}
            <Text variant="overline" color={colors.muted} style={{ paddingHorizontal: 16, paddingTop: 12 }}>{t('menu.family')}</Text>
            {me ? (
              <FamilyRow name={personName(me, lang, tc)} rel={t('menu.you')} initials={initialsOf(personName(me, lang, tc))} gradient active={!actingFor} onPress={() => { setActingFor(null); onClose(); }} />
            ) : null}
            {family.data?.children.map((c, i) => (
              <FamilyRow key={c.id} name={personName(c, lang, tc)} rel={tc(`${c.relationship}, ${c.age}`)} initials={initialsOf(personName(c, lang, tc))} color={CHILD_COLORS[i % CHILD_COLORS.length]} active={actingFor === c.id} onPress={() => { setActingFor(c.id); onClose(); }} />
            ))}
            {item('plus', t('menu.addChild'), addChild)}
            <View style={{ height: 1, backgroundColor: colors.border2, marginVertical: 6 }} />
            {item('layers', t('timeline.title'), () => go('/patient/timeline'))}
            {item('lock', t('sharing.title'), () => go('/patient/sharing'))}
            {item('user', t('menu.profile'), () => go('/patient/profile'))}
            {item('globe', t('menu.language'), () => go('/patient/language'))}
            {item('card', t('menu.subscription'), () => go('/patient/subscription'))}
            {item('shield', t('menu.privacy'), () => go('/patient/privacy'))}
            {item('logout', t('menu.signOut'), () => { onClose(); void signOut().then(() => router.replace('/portal')); }, true)}
            <View style={{ height: 8 }} />
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function FamilyRow({ name, rel, initials, active, onPress, color, gradient }: { name: string; rel: string; initials: string; active: boolean; onPress: () => void; color?: string; gradient?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="menuitemradio" accessibilityState={{ checked: active }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16, backgroundColor: active ? colors.primaryTint : 'transparent' }}>
      <Avatar initials={initials} size={36} bg={color} gradient={gradient ? [colors.headerFrom, colors.headerTo] : undefined} />
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong">{name}</Text>
        <Text variant="small" color={colors.muted}>{rel}</Text>
      </View>
      {active ? <Icon name="check" color={colors.primary} size={18} /> : null}
    </Pressable>
  );
}
