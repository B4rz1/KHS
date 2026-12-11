import { LinearGradient } from 'expo-linear-gradient';
import { router, usePathname } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLang, useT } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { staffMe, type StaffMe } from '@/features/clinician';
import { initialsOf } from '@/features/names';
import { Avatar, colors, Flag, Icon, Text, transition, useLayout, type IconName } from '@/ui';

export interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  badge?: number;
  /** Paths that also mark this item active (e.g. /patient/record/labs for Record). */
  match?: string[];
}

/** The flag in a small glass tile, as the KHS logo mark. */
export function LogoMark({ size = 40 }: { size?: number }) {
  const t = useT();
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}>
      <Flag width={size * 0.62} label={t('brand.flagLabel')} />
    </View>
  );
}

/** The dark KHS bar with the flag: used at the top of the side menu and on phone home screens. */
export function BrandBar({ subtitle, right }: { subtitle?: string; right?: ReactNode }) {
  const t = useT();
  // Reaches up behind the iPhone status bar (clock and battery) when KHS runs from the Home Screen.
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient colors={[colors.headerFrom, colors.headerMid]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={{ paddingHorizontal: 16, paddingTop: insets.top + 14, paddingBottom: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <LogoMark />
      <View style={{ flex: 1 }}>
        <Text variant="h3" color={colors.white} style={{ letterSpacing: 1.5 }}>{t('brand.khs')}</Text>
        <Text variant="caption" color="rgba(255,255,255,.75)" numberOfLines={1}>{subtitle ?? t('brand.system')}</Text>
      </View>
      {right}
    </LinearGradient>
  );
}

/**
 * Menu links switch the page rather than stacking a new copy on top of the last one: go back to the
 * area's first screen, then open the chosen page. Keeps one page alive at a time, so switching is instant
 * and the browser's back button does not replay every page visited.
 */
export function openFromMenu(href: string, path: string) {
  if (path === href) return;
  if (router.canDismiss()) router.dismissAll();
  router.navigate(href as never);
}

function isActive(path: string, item: NavItem, home: string) {
  if (item.href === home) return path === home || path === `${home}/`;
  return [item.href, ...(item.match ?? [])].some((h) => path === h || path.startsWith(`${h}/`));
}

/**
 * Responsive frame. On iPad and PC a fixed side menu holds the navigation; on phones the
 * screens use bottom tabs instead and this renders only its children.
 */
export interface NavGroup { title?: string; items: NavItem[] }

export function AppShell({ items = [], extra, extraTitle, groups, home, subtitle, user, children }: { items?: NavItem[]; extra?: NavItem[]; extraTitle?: string; groups?: NavGroup[]; home: string; subtitle?: string; user?: { name: string; detail?: string }; children: ReactNode }) {
  const { wide, desktop } = useLayout();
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
      <Pressable key={it.href} onPress={() => openFromMenu(it.href, path)} accessibilityRole="link" accessibilityState={{ selected: on }}
        style={(state) => [{
          flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 42, paddingVertical: 8, paddingHorizontal: 12, marginHorizontal: 12, marginVertical: 1, borderRadius: 12,
          backgroundColor: on ? 'rgba(16,185,129,0.16)' : (state as { hovered?: boolean }).hovered ? 'rgba(255,255,255,0.06)' : 'transparent',
        }, transition]}>
        {on ? <View style={{ position: 'absolute', start: -12, top: 10, bottom: 10, width: 4, borderRadius: 2, backgroundColor: colors.accent }} /> : null}
        <Icon name={it.icon} color={on ? colors.accentSoft : 'rgba(255,255,255,0.62)'} size={19} strokeWidth={on ? 2.3 : 1.9} />
        <Text variant="small" weight={on ? 700 : 500} color={on ? colors.white : 'rgba(255,255,255,0.78)'} style={{ flex: 1, fontSize: 15, lineHeight: 20 }}>{it.label}</Text>
        {it.badge ? (
          <View style={{ minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.emergencyLight, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
            <Text variant="caption" weight={700} color={colors.white} align="center" style={{ fontSize: 12, lineHeight: 16 }}>{String(it.badge)}</Text>
          </View>
        ) : null}
      </Pressable>
    );
  };

  const initials = who ? initialsOf(who.name) : '';

  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.bgMid }}>
      <LinearGradient colors={[colors.ink, colors.inkSoft, '#0B3A35']} locations={[0, 0.6, 1]} start={{ x: 0, y: 0 }} end={{ x: 0.4, y: 1 }}
        style={{ width: desktop ? 280 : 240, paddingTop: insets.top }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 22, paddingBottom: 18 }}>
          <LogoMark size={42} />
          <View style={{ flex: 1 }}>
            <Text variant="h3" color={colors.white} style={{ letterSpacing: 2, fontSize: 20 }}>{t('brand.khs')}</Text>
            <Text variant="caption" color="rgba(255,255,255,.6)" numberOfLines={1}>{subtitle ?? t('brand.system')}</Text>
          </View>
        </View>
        <ScrollView contentContainerStyle={{ paddingVertical: 6 }}>
          {(groups ?? [{ items }, ...(extra?.length ? [{ title: extraTitle, items: extra }] : [])]).map((g, i) => (
            <View key={g.title ?? `g${i}`} accessibilityRole="list">
              {i ? (g.title ? <Text variant="overline" color="rgba(255,255,255,0.45)" style={{ marginTop: 18, marginBottom: 6, marginHorizontal: 24 }}>{g.title}</Text> : <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.08)', marginVertical: 12, marginHorizontal: 24 }} />) : null}
              {g.items.map(link)}
            </View>
          ))}
        </ScrollView>
        <View style={{ padding: 14, gap: 12, paddingBottom: 16 + insets.bottom }}>
          {who ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' }}>
              <Avatar initials={initials} size={38} />
              <View style={{ flex: 1 }}>
                <Text variant="smallStrong" color={colors.white} numberOfLines={1}>{who.name}</Text>
                {who.detail ? <Text variant="caption" color="rgba(255,255,255,0.6)" numberOfLines={1}>{who.detail}</Text> : null}
              </View>
              <Pressable onPress={() => void signOut().then(() => router.replace(status === 'clinician' ? '/clinician-sign-in' : '/sign-in'))} accessibilityRole="button" accessibilityLabel={t('menu.signOut')}
                style={(s) => [{ width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: (s as { hovered?: boolean }).hovered ? 'rgba(255,255,255,0.12)' : 'transparent' }, transition]}>
                <Icon name="logout" color="rgba(255,255,255,0.75)" size={18} />
              </Pressable>
            </View>
          ) : (
            <Pressable onPress={() => void signOut().then(() => router.replace(status === 'clinician' ? '/clinician-sign-in' : '/sign-in'))} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40, paddingHorizontal: 8 }}>
              <Icon name="logout" color="rgba(255,255,255,0.75)" size={18} />
              <Text color={colors.white}>{t('menu.signOut')}</Text>
            </Pressable>
          )}
          <View style={{ flexDirection: 'row', gap: 4, padding: 4, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.25)' }} accessibilityRole="radiogroup" accessibilityLabel={t('menu.language')}>
            {([['en', 'English'], ['ckb', 'کوردی'], ['ar', 'العربية']] as const).map(([code, label]) => (
              <Pressable key={code} onPress={() => void setLang(code)} accessibilityRole="radio" accessibilityState={{ checked: lang === code }}
                style={[{ flex: 1, minHeight: 32, borderRadius: 9, backgroundColor: lang === code ? 'rgba(255,255,255,0.14)' : 'transparent', alignItems: 'center', justifyContent: 'center' }, transition]}>
                <Text variant="caption" weight={lang === code ? 700 : 500} color={lang === code ? colors.white : 'rgba(255,255,255,0.6)'} align="center">{label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </LinearGradient>
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}
