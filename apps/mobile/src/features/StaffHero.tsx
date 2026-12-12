import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useLang } from '@/lib/i18n';
import { BrandSymbol, colors, FONT, Icon, PressableScale, Text, useLayout, type IconName } from '@/ui';
import { useToday } from './GreetingCard';

export interface HeroStat {
  key: string;
  label: string;
  value: number | undefined;
  /** Shown in place of the number (e.g. "17%"). */
  display?: string;
  icon: IconName;
  /** Needs attention: the number shows in gold with a dot. */
  alert?: boolean;
  /** Selected filter (when the tiles switch the list below). */
  active?: boolean;
  onPress?: () => void;
}

/**
 * Header for every staff workspace (clinic, pharmacy, laboratory, imaging): who is signed in, where,
 * today's date, and the counts that matter, on the KHS green. Tiles can switch the list below.
 */
export function StaffHero({ eyebrow, person, title, subtitle, stats, children }: { eyebrow: string; person?: string; title: string; subtitle?: string; stats: HeroStat[]; children?: ReactNode }) {
  const { d, rtl } = useLang();
  const { wide, size } = useLayout();
  const today = useToday();
  const side = rtl ? 'left' : 'right';
  const mark = wide ? 280 : 200;
  return (
    <LinearGradient colors={[colors.headerFrom, colors.primaryDeeper, colors.primaryDark]} locations={[0, 0.5, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={{ borderRadius: wide ? 26 : 22, padding: wide ? 28 : 18, gap: wide ? 18 : 14, overflow: 'hidden', boxShadow: '0 18px 40px rgba(7,46,27,0.26)' } as object}>
      <View pointerEvents="none" style={{ position: 'absolute', width: 420, height: 420, borderRadius: 210, backgroundColor: 'rgba(253,185,19,0.09)', top: -240, [side]: -120 }} />
      <View pointerEvents="none" style={{ position: 'absolute', [side]: wide ? -30 : -60, top: wide ? -40 : -30, opacity: 0.08 }}>
        <BrandSymbol size={mark} tone="white" />
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, flexDirection: 'row' }}>
        <View style={{ flex: 1, backgroundColor: '#E3232C' }} /><View style={{ flex: 1, backgroundColor: '#FFFFFF' }} /><View style={{ flex: 1, backgroundColor: '#16924F' }} />
      </View>

      <View style={{ flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'flex-end' : 'stretch', gap: 12 }}>
        <View style={{ flex: wide ? 1 : undefined, gap: 4 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, minHeight: 26, borderRadius: 13, backgroundColor: 'rgba(253,185,19,0.16)' }}>
              <Text variant="caption" weight={700} color="#FDD46A" style={{ fontSize: 12, lineHeight: 16 }}>{eyebrow}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, minHeight: 26, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.10)' }}>
              <Icon name="calendar" color="rgba(255,255,255,0.8)" size={12} strokeWidth={2.4} />
              <Text variant="caption" weight={600} color="rgba(255,255,255,0.85)" style={{ fontSize: 12, lineHeight: 16 }}>{today}</Text>
            </View>
          </View>
          {person ? <Text variant={wide ? 'body' : 'small'} color="rgba(255,255,255,0.78)" weight={500}>{person}</Text> : null}
          <Text variant={wide ? 'display' : 'h1'} color="#FFFFFF" accessibilityRole="header" style={wide ? { fontSize: 34, lineHeight: 42 } : { fontSize: 26, lineHeight: 34 }}>{title}</Text>
          {subtitle ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name="pin" color="rgba(255,255,255,0.65)" size={13} />
              <Text variant="small" color="rgba(255,255,255,0.72)">{subtitle}</Text>
            </View>
          ) : null}
        </View>
        {children ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View> : null}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: wide ? 12 : 8 }}>
        {stats.map((s) => {
          const iconBox = (
            <View style={{ width: wide ? 28 : 26, height: wide ? 28 : 26, borderRadius: 9, backgroundColor: s.active ? colors.primary : 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={s.icon} color={s.active ? '#FFFFFF' : 'rgba(255,255,255,0.9)'} size={wide ? 15 : 14} strokeWidth={2.2} />
            </View>
          );
          const number = <Text style={{ fontFamily: FONT.display[800], fontSize: wide ? 30 : 22, lineHeight: wide ? 36 : 28, color: s.active ? colors.text : s.alert && s.value ? '#FDD46A' : '#FFFFFF' }}>{s.display ?? (s.value === undefined ? '–' : d(s.value.toLocaleString('en')))}</Text>;
          const dot = s.alert && s.value ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#FDB913' }} /> : null;
          const body = (
            <>
              {wide ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>{iconBox}{dot}</View> : null}
              {wide ? number : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>{iconBox}{number}<View style={{ flex: 1 }} />{dot}</View>}
              <Text variant="caption" weight={600} numberOfLines={2} color={s.active ? colors.muted : 'rgba(255,255,255,0.78)'} style={{ fontSize: wide ? 12.5 : 12, lineHeight: 16 }}>{s.label}</Text>
            </>
          );
          const style = {
            flexGrow: 1, flexBasis: size === 'phone' ? (stats.length > 3 ? '45%' : '28%') : 0, minWidth: wide ? 140 : 0,
            padding: wide ? 14 : 10, gap: wide ? 6 : 4, borderRadius: wide ? 16 : 14,
            backgroundColor: s.active ? '#FFFFFF' : 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: s.active ? '#FFFFFF' : 'rgba(255,255,255,0.14)',
          } as const;
          return s.onPress ? (
            <PressableScale key={s.key} onPress={s.onPress} accessibilityRole="button" accessibilityState={{ selected: !!s.active }} accessibilityLabel={`${s.label}: ${s.value ?? ''}`} style={style}>{body}</PressableScale>
          ) : (
            <View key={s.key} style={style} accessible accessibilityLabel={`${s.label}: ${s.value ?? ''}`}>{body}</View>
          );
        })}
      </View>
    </LinearGradient>
  );
}

/** A light button for use on the green hero. */
export function HeroButton({ title, icon, onPress }: { title: string; icon: IconName; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} accessibilityRole="button"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 36, paddingHorizontal: 12, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' }}>
      <Icon name={icon} color="#FFFFFF" size={15} />
      <Text variant="smallStrong" color="#FFFFFF" style={{ fontSize: 14 }}>{title}</Text>
    </PressableScale>
  );
}
