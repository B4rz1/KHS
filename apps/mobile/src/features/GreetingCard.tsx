import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';
import Svg, { Circle, Path, Polygon } from 'react-native-svg';
import { useLang, useT } from '@/lib/i18n';
import type { Profile } from '@/lib/queries';
import { colors, Icon, Text, useLayout, type IconName } from '@/ui';

/** Hour of day in Iraq (UTC+3, no daylight saving). */
const iraqHour = () => (new Date().getUTCHours() + 3) % 24;

/** Faint sun (day) or moon (evening) drawn in the corner of the card. */
function SkyMark({ size, night }: { size: number; night: boolean }) {
  const c = 50;
  const rays = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    const p = (r: number, da = 0) => `${c + Math.cos(a + da) * r},${c + Math.sin(a + da) * r}`;
    return <Polygon key={i} points={`${p(48)} ${p(36, 0.16)} ${p(36, -0.16)}`} fill="#FFFFFF" />;
  });
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" style={{ opacity: 0.12 }}>
      {night ? <Path d="M62 18a32 32 0 1 0 20 56A28 28 0 0 1 62 18z" fill="#FFFFFF" /> : (<>{rays}<Circle cx={c} cy={c} r={26} fill="#FFFFFF" /></>)}
    </Svg>
  );
}

function Pill({ icon, text, label }: { icon: IconName; text: string; label: string }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${text}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingStart: 6, paddingEnd: 14, minHeight: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(8px)' } as object}>
      <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} color="#FFFFFF" size={15} strokeWidth={2.3} />
      </View>
      <Text variant="smallStrong" color="#FFFFFF" style={{ fontSize: 15 }}>{text}</Text>
    </View>
  );
}

/** A faint heartbeat line across the card. */
function Pulse({ width }: { width: number }) {
  return (
    <Svg width={width} height={80} viewBox="0 0 400 80" preserveAspectRatio="none" style={{ opacity: 0.13 }}>
      <Path d="M0 50 H120 L135 50 L148 20 L162 72 L176 8 L190 60 L200 50 H260 L270 44 L280 50 H400" stroke="#FFFFFF" strokeWidth={1.5} fill="none" strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}

/** Greeting card at the top of the patient home: name, blood group, main allergy, KHS number and age. */
export function GreetingCard({ p, name }: { p: Profile | undefined; name: string }) {
  const t = useT();
  const { tc, d, rtl } = useLang();
  const { wide } = useLayout();
  const h = iraqHour();
  const greeting = t(h < 12 ? 'home.morning' : h < 17 ? 'home.afternoon' : 'home.evening');
  const mark = wide ? 200 : 140;
  return (
    <LinearGradient colors={[colors.primaryDeeper, colors.primaryDark, colors.primary]} locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={{ borderRadius: wide ? 28 : 24, paddingHorizontal: wide ? 36 : 22, paddingVertical: wide ? 32 : 24, overflow: 'hidden', gap: 6, boxShadow: '0 18px 40px rgba(4,120,87,0.28)' } as object}>
      <View pointerEvents="none" style={{ position: 'absolute', width: 420, height: 420, borderRadius: 210, backgroundColor: 'rgba(110,231,183,0.18)', top: -220, [rtl ? 'left' : 'right']: -120 }} />
      <View pointerEvents="none" style={{ position: 'absolute', width: 300, height: 300, borderRadius: 150, backgroundColor: 'rgba(56,189,248,0.16)', bottom: -190, [rtl ? 'right' : 'left']: '30%' }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: -18 }}><Pulse width={1400} /></View>
      <View pointerEvents="none" style={{ position: 'absolute', [rtl ? 'left' : 'right']: wide ? 24 : -20, top: '50%', marginTop: -mark / 2 }}>
        <SkyMark size={mark} night={h >= 17 || h < 5} />
      </View>
      <Text variant={wide ? 'title' : 'body'} color="rgba(255,255,255,0.82)" weight={500}>{greeting}</Text>
      <Text variant={wide ? 'display' : 'h1'} color="#FFFFFF" accessibilityRole="header" style={wide ? { fontSize: 40, lineHeight: 48 } : undefined}>{name}</Text>
      {p ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
          {p.bloodType ? <Pill icon="drop" text={`\u2066${p.bloodType}\u2069`} label={t('profile.bloodGroup')} /> : null}
          {p.mainAllergy ? <Pill icon="alert" text={tc(p.mainAllergy)} label={t('home.allergy')} /> : null}
          <Pill icon="card" text={`\u2066${d(p.khsId)}\u2069`} label={t('home.khsNumber')} />
          <Pill icon="user" text={t('home.ageYears', { n: d(String(p.age)) })} label={t('home.age')} />
        </View>
      ) : null}
    </LinearGradient>
  );
}
