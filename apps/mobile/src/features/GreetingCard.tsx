import { LinearGradient } from 'expo-linear-gradient';
import { View } from 'react-native';
import Svg, { Circle, Path, Polygon } from 'react-native-svg';
import { useLang, useT } from '@/lib/i18n';
import type { Profile } from '@/lib/queries';
import { Text, useLayout } from '@/ui';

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
    <Svg width={size} height={size} viewBox="0 0 100 100" style={{ opacity: 0.16 }}>
      {night ? <Path d="M62 18a32 32 0 1 0 20 56A28 28 0 0 1 62 18z" fill="#FFFFFF" /> : (<>{rays}<Circle cx={c} cy={c} r={26} fill="#FFFFFF" /></>)}
    </Svg>
  );
}

function Pill({ icon, text, label }: { icon: string; text: string; label: string }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${text}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, minHeight: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.18)' }}>
      <Text style={{ fontSize: 16 }}>{icon}</Text>
      <Text variant="bodyStrong" color="#FFFFFF">{text}</Text>
    </View>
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
    <LinearGradient colors={['#16A085', '#12A3A1', '#2E86DE']} locations={[0, 0.5, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={{ borderRadius: 20, paddingHorizontal: wide ? 32 : 20, paddingVertical: wide ? 28 : 22, overflow: 'hidden', gap: 6 }}>
      <View pointerEvents="none" style={{ position: 'absolute', [rtl ? 'left' : 'right']: wide ? 24 : -20, top: '50%', marginTop: -mark / 2 }}>
        <SkyMark size={mark} night={h >= 17 || h < 5} />
      </View>
      <Text variant={wide ? 'h3' : 'body'} color="rgba(255,255,255,0.88)" weight={500}>{greeting}</Text>
      <Text variant={wide ? 'display' : 'h1'} color="#FFFFFF" accessibilityRole="header">{name}</Text>
      {p ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
          {p.bloodType ? <Pill icon="🩸" text={`\u2066${p.bloodType}\u2069`} label={t('profile.bloodGroup')} /> : null}
          {p.mainAllergy ? <Pill icon="⚠️" text={tc(p.mainAllergy)} label={t('home.allergy')} /> : null}
          <Pill icon="🪪" text={`\u2066${d(p.khsId)}\u2069`} label={t('home.khsNumber')} />
          <Pill icon="👤" text={t('home.ageYears', { n: d(String(p.age)) })} label={t('home.age')} />
        </View>
      ) : null}
    </LinearGradient>
  );
}
