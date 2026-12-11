import { router, usePathname } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLang, useT } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { staffMe, type StaffMe } from '@/features/clinician';
import { colors, Flag, Icon, Text, useLayout, type IconName } from '@/ui';

export interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  badge?: number;
  /** Paths that also mark this item active (e.g. /patient/record/labs for Record). */
  match?: string[];
}

/** The dark green KHS bar with the flag: used at the top of the side menu and on phone home screens. */
export function BrandBar({ subtitle, right }: { subtitle?: string; right?: ReactNode }) {
  const t = useT();
  return (
    <View style={{ backgroundColor: colors.headerFrom, paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Flag width={34} label={t('brand.flagLabel')} />
      <View style={{ flex: 1 }}>
        <Text variant="h3" color={colors.white} style={{ letterSpacing: 1 }}>{t('brand.khs')}</Text>
        <Text variant="caption" color="rgba(255,255,255,.88)">{subtitle ?? t('brand.system')}</Text>
      </View>
      {right}
    </View>
  );
}

function isActive(path: string, item: NavItem, home: string) {
  if (item.href === home) return path === home || path === `${home}/`;
  return [item.href, ...(item.match ?? [])].some((h) => path === h || path.startsWith(`${h}/`));
}

/**
 * Responsive frame. On iPad and PC a fixed side menu holds the navigation; on phones the
 * screens use bottom tabs instead and this renders only its children.
 */
export function AppShell({ items, extra, extraTitle, home, subtitle, user, children }: { items: NavItem[]; extra?: NavItem[]; extraTitle?: string; home: string; subtitle?: string; user?: { name: string; detail?: string }; children: ReactNode }) {
  const { wide } = useLayout();
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const t = useT();
  const { signOut, status } = useSession();
  const { lang, setLang, tc } = useLang();
  const staff = useQuery({ ...staffMe, enabled: wide && !user && status === 'clinician' });
  const me = useQuery({ queryKey: ['shell', 'me'], queryFn: () => api<{ fullName: string; khsId: string }>('/me'), enabled: wide && !user && status === 'patient', staleTime: 5 * 60_000 });
  const who = user ?? (staff.data ? { name: tc(staff.data.fullName), detail: staff.data.facility ? tc(staff.data.facility.name) : t(`ministry.role${staff.data.role as StaffMe['role']}`) } : me.data ? { name: tc(me.data.fullName), detail: me.data.khsId } : undefined);
  if (!wide) return <>{children}</>;

  const link = (it: NavItem) => {
    const on = isActive(path, it, home);
    return (
      <Pressable key={it.href} onPress={() => router.navigate(it.href as never)} accessibilityRole="link" accessibilityState={{ selected: on }}
        style={(state) => ({
          flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingHorizontal: 12, marginHorizontal: 12, marginVertical: 1, borderRadius: 10,
          backgroundColor: on ? colors.primary : (state as { hovered?: boolean }).hovered ? colors.bgMid : 'transparent',
        })}>
        <Icon name={it.icon} color={on ? colors.white : colors.muted} size={20} />
        <Text variant={on ? 'bodyStrong' : 'body'} color={on ? colors.white : colors.text} style={{ flex: 1 }}>{it.label}</Text>
        {it.badge ? (
          <View style={{ minWidth: 22, height: 22, borderRadius: 11, backgroundColor: on ? colors.white : colors.emergency, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
            <Text variant="caption" weight={700} color={on ? colors.emergency : colors.white} align="center">{String(it.badge)}</Text>
          </View>
        ) : null}
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.bgMid }}>
      <View style={{ width: 272, backgroundColor: colors.white, borderEndWidth: 1, borderEndColor: colors.border, paddingTop: insets.top }}>
        <BrandBar subtitle={subtitle} />
        <ScrollView contentContainerStyle={{ paddingVertical: 12 }}>
          {items.map(link)}
          {extra?.length ? (extraTitle ? <Text variant="overline" color={colors.muted} style={{ marginTop: 18, marginBottom: 6, marginHorizontal: 24 }}>{extraTitle}</Text> : <View style={{ height: 1, backgroundColor: colors.border2, marginVertical: 12, marginHorizontal: 24 }} />) : null}
          {extra?.map(link)}
        </ScrollView>
        <View style={{ borderTopWidth: 1, borderTopColor: colors.border2, padding: 16, gap: 12, paddingBottom: 16 + insets.bottom }}>
          {who ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }}>
                <Text variant="smallStrong" color={colors.primaryDeeper}>{who.name.split(/\s+/).filter((w) => !/^(Dr|Nurse|Pharmacist)$/.test(w)).slice(0, 2).map((w) => w[0]).join('')}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="smallStrong" numberOfLines={1}>{who.name}</Text>
                {who.detail ? <Text variant="caption" color={colors.muted} numberOfLines={1}>{who.detail}</Text> : null}
              </View>
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 6 }} accessibilityRole="radiogroup" accessibilityLabel={t('menu.language')}>
            {([['en', 'English'], ['ckb', 'کوردی'], ['ar', 'العربية']] as const).map(([code, label]) => (
              <Pressable key={code} onPress={() => void setLang(code)} accessibilityRole="radio" accessibilityState={{ checked: lang === code }}
                style={{ flex: 1, minHeight: 34, borderRadius: 8, borderWidth: 1, borderColor: lang === code ? colors.primary : colors.border, backgroundColor: lang === code ? colors.primaryTint : colors.white, alignItems: 'center', justifyContent: 'center' }}>
                <Text variant="caption" weight={lang === code ? 700 : 400} color={lang === code ? colors.primaryDeeper : colors.text} align="center">{label}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable onPress={() => void signOut().then(() => router.replace(status === 'clinician' ? '/clinician-sign-in' : '/sign-in'))} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40 }}>
            <Icon name="logout" color={colors.link} size={18} />
            <Text color={colors.link} style={{ textDecorationLine: 'underline' }}>{t('menu.signOut')}</Text>
          </Pressable>
        </View>
      </View>
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}
