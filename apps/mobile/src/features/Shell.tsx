import { router, usePathname } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLang, useT } from '@/lib/i18n';
import { useSession } from '@/lib/session';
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
export function AppShell({ items, extra, home, subtitle, children }: { items: NavItem[]; extra?: NavItem[]; home: string; subtitle?: string; children: ReactNode }) {
  const { wide } = useLayout();
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const t = useT();
  const { signOut, status } = useSession();
  const { lang, setLang } = useLang();
  if (!wide) return <>{children}</>;

  const link = (it: NavItem) => {
    const on = isActive(path, it, home);
    return (
      <Pressable key={it.href} onPress={() => router.navigate(it.href as never)} accessibilityRole="link" accessibilityState={{ selected: on }}
        style={(state) => ({
          flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 16,
          backgroundColor: on ? colors.primaryTint : (state as { hovered?: boolean }).hovered ? colors.bgMid : 'transparent',
          borderStartWidth: 4, borderStartColor: on ? colors.primary : 'transparent',
        })}>
        <Icon name={it.icon} color={on ? colors.primary : colors.muted} size={20} />
        <Text variant={on ? 'bodyStrong' : 'body'} color={on ? colors.primaryDeeper : colors.text} style={{ flex: 1 }}>{it.label}</Text>
        {it.badge ? (
          <View style={{ minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.emergency, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
            <Text variant="caption" weight={700} color={colors.white} align="center">{String(it.badge)}</Text>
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
          {extra?.length ? <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 12, marginHorizontal: 16 }} /> : null}
          {extra?.map(link)}
        </ScrollView>
        <View style={{ borderTopWidth: 1, borderTopColor: colors.border, padding: 16, gap: 10, paddingBottom: 16 + insets.bottom }}>
          <View style={{ flexDirection: 'row', gap: 6 }} accessibilityRole="radiogroup" accessibilityLabel={t('menu.language')}>
            {([['en', 'English'], ['ckb', 'کوردی'], ['ar', 'العربية']] as const).map(([code, label]) => (
              <Pressable key={code} onPress={() => void setLang(code)} accessibilityRole="radio" accessibilityState={{ checked: lang === code }}
                style={{ flex: 1, minHeight: 36, borderRadius: 4, borderWidth: 1, borderColor: lang === code ? colors.primary : colors.border, backgroundColor: lang === code ? colors.primaryTint : colors.white, alignItems: 'center', justifyContent: 'center' }}>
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
