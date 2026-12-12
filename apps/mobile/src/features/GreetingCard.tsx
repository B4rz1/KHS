import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { dayName, iraqDayParts, monthName } from '@khs/i18n';
import { useLang, useT } from '@/lib/i18n';
import type { Profile } from '@/lib/queries';
import { BrandSymbol, colors, Icon, Text, useLayout, type IconName } from '@/ui';

/** Hour of day in Iraq (UTC+3, no daylight saving). */
const iraqHour = () => (new Date().getUTCHours() + 3) % 24;

function Pill({ icon, text, label, compact }: { icon: IconName; text: string; label: string; compact?: boolean }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${text}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingStart: 5, paddingEnd: compact ? 11 : 14, minHeight: compact ? 34 : 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', backdropFilter: 'blur(8px)' } as object}>
      <View style={{ width: compact ? 24 : 28, height: compact ? 24 : 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} color="#FFFFFF" size={compact ? 13 : 15} strokeWidth={2.3} />
      </View>
      <Text variant="smallStrong" color="#FFFFFF" style={{ fontSize: compact ? 14 : 15 }}>{text}</Text>
    </View>
  );
}

/** A faint heartbeat line across the foot of the card. */
function Pulse({ width }: { width: number }) {
  return (
    <Svg width={width} height={70} viewBox="0 0 400 70" preserveAspectRatio="none" style={{ opacity: 0.12 }}>
      <Path d="M0 46 H120 L135 46 L148 18 L162 64 L176 6 L190 54 L200 46 H260 L270 40 L280 46 H400" stroke="#FFFFFF" strokeWidth={1.4} fill="none" strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}

/** Today in Iraq, e.g. "Saturday 12 December". */
export function useToday() {
  const { lang, d } = useLang();
  const p = iraqDayParts(new Date());
  return d(`${dayName(p.weekday, lang)} ${p.day} ${monthName(p.month, lang)}`);
}

/**
 * Greeting card at the top of the patient home: today's date, a greeting, the person's name, and the
 * facts staff ask for most (blood group, main allergy, KHS number, age). The KHS sun sits faintly behind.
 */
export function GreetingCard({ p, name }: { p: Profile | undefined; name: string }) {
  const t = useT();
  const { tc, d, rtl } = useLang();
  const { wide } = useLayout();
  const today = useToday();
  const h = iraqHour();
  const greeting = t(h < 12 ? 'home.morning' : h < 17 ? 'home.afternoon' : 'home.evening');
  const mark = wide ? 300 : 210;
  const side = rtl ? 'left' : 'right';
  return (
    <LinearGradient colors={[colors.headerFrom, colors.primaryDeeper, colors.primaryDark]} locations={[0, 0.45, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={{ borderRadius: wide ? 28 : 24, paddingHorizontal: wide ? 36 : 20, paddingTop: wide ? 30 : 20, paddingBottom: wide ? 30 : 20, overflow: 'hidden', gap: 4, boxShadow: '0 20px 44px rgba(7,46,27,0.30)' } as object}>
      {/* Soft light, the KHS sun and a heartbeat line: decoration only. */}
      <View pointerEvents="none" style={{ position: 'absolute', width: 460, height: 460, borderRadius: 230, backgroundColor: 'rgba(253,185,19,0.10)', top: -260, [side]: -140 }} />
      <View pointerEvents="none" style={{ position: 'absolute', width: 320, height: 320, borderRadius: 160, backgroundColor: 'rgba(22,146,79,0.35)', bottom: -210, [rtl ? 'right' : 'left']: '22%' }} />
      <View pointerEvents="none" style={{ position: 'absolute', [side]: wide ? -40 : -70, top: '50%', marginTop: -mark / 2, opacity: 0.09 }}>
        <BrandSymbol size={mark} tone="white" />
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: -14 }}><Pulse width={1400} /></View>
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, flexDirection: 'row' }}>
        <View style={{ flex: 1, backgroundColor: '#E3232C' }} /><View style={{ flex: 1, backgroundColor: '#FFFFFF' }} /><View style={{ flex: 1, backgroundColor: '#16924F' }} />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: wide ? 6 : 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, minHeight: 26, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.10)' }}>
          <Icon name="calendar" color="#FDB913" size={13} strokeWidth={2.4} />
          <Text variant="caption" weight={700} color="rgba(255,255,255,0.88)" style={{ fontSize: 12, lineHeight: 16 }}>{today}</Text>
        </View>
      </View>
      <Text variant={wide ? 'title' : 'body'} color="rgba(255,255,255,0.80)" weight={500}>{greeting}</Text>
      <Text variant={wide ? 'display' : 'h1'} color="#FFFFFF" accessibilityRole="header" numberOfLines={2} style={wide ? { fontSize: 40, lineHeight: 48 } : { fontSize: 28, lineHeight: 36 }}>{name}</Text>
      {p ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: wide ? 14 : 10 }}>
          {p.bloodType ? <Pill compact={!wide} icon="drop" text={`⁦${p.bloodType}⁩`} label={t('profile.bloodGroup')} /> : null}
          {p.mainAllergy ? <Pill compact={!wide} icon="alert" text={tc(p.mainAllergy)} label={t('home.allergy')} /> : null}
          <Pill compact={!wide} icon="card" text={`⁦${d(p.khsId)}⁩`} label={t('home.khsNumber')} />
          <Pill compact={!wide} icon="user" text={t('home.ageYears', { n: d(String(p.age)) })} label={t('home.age')} />
        </View>
      ) : null}
    </LinearGradient>
  );
}
