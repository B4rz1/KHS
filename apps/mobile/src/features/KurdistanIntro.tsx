import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, G, Path, RadialGradient, Rect, Stop, LinearGradient as SvgLinear } from 'react-native-svg';
import { useLang, useT } from '@/lib/i18n';
import { BRAND, colors, Icon, Text } from '@/ui';
import { PLUS, RAYS, WORD_EN, WORD_KHS, WORD_KU } from '@/ui/brand/marks';

/**
 * The Kurdistan welcome animation after sign-in (about 12 seconds). Everything is drawn as vectors,
 * so it is sharp on every screen, and only transforms and opacity move, so it stays smooth on phones.
 * 1. Dawn over the mountains: stars fade, the sun rises behind layered ridges, mist and birds drift;
 *    "Welcome back, <first name>".
 * 2. Erbil Citadel at golden hour: the mound, the ring of house walls, the main gate with its flag,
 *    windows lighting up one by one, the city behind.
 * 3. The Kurdistan flag waving, then its sun becomes the KHS mark and the title appears.
 * Three segments at the top show progress. "Skip" is the only way to leave early;
 * otherwise the animation plays to the end and moves on by itself.
 */

const TOTAL = 13000;
const NATIVE = Platform.OS !== 'web';
const GOLD = '#FDB913';
const RED = colors.flagRed;
const GREEN = colors.flagGreen;
const SHOTS = [
  { from: 0, to: 4300 },
  { from: 3900, to: 8300 },
  { from: 7900, to: TOTAL },
] as const;
const FADE = 650;
const RIBBONS = ['#E3232C', '#FFFFFF', '#0F7B42'];
/** The 21 rays of the KHS sun, one path each, so they can shoot out one after another. */
const RAY_LIST = RAYS.split('Z').filter(Boolean).map((d) => d + 'Z');
/** Light beams: 14 thin wedges from the centre. */
const BEAMS = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2;
  const w = 0.07;
  const p = (t: number) => `${(Math.cos(t) * 100).toFixed(1)},${(Math.sin(t) * 100).toFixed(1)}`;
  return `M0,0L${p(a - w)}L${p(a + w)}Z`;
});

// The 21-ray Kurdistan sun, on a 24 by 24 box.
const SUN = 'M12.00 2.00 L12.92 5.87 L14.95 2.44 L14.69 6.41 L17.63 3.74 L16.22 7.46 L19.82 5.77 L17.37 8.90 L21.31 8.35 L18.04 10.62 L21.97 11.25 L18.18 12.46 L21.75 14.23 L17.77 14.27 L20.66 17.00 L16.85 15.87 L18.80 19.33 L15.49 17.12 L16.34 21.01 L13.83 17.92 L13.49 21.89 L12.00 18.20 L10.51 21.89 L10.17 17.92 L7.66 21.01 L8.51 17.12 L5.20 19.33 L7.15 15.87 L3.34 17.00 L6.23 14.27 L2.25 14.23 L5.82 12.46 L2.03 11.25 L5.96 10.62 L2.69 8.35 L6.63 8.90 L4.18 5.77 L7.78 7.46 L6.37 3.74 L9.31 6.41 L9.05 2.44 L11.08 5.87Z';

/* ---------- Drawing helpers (computed once) ---------- */

/** A small seeded random generator, so the scenery is the same on every device. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A mountain ridge across a 1000 by 400 box: midpoint displacement, then a filled shape and its top line. */
function ridge(seed: number, base: number, rough: number) {
  const r = rng(seed);
  const n = 128;
  const ys = new Array<number>(n + 1).fill(0);
  ys[0] = base + (r() - 0.5) * rough;
  ys[n] = base + (r() - 0.5) * rough;
  let step = n;
  let amp = rough;
  while (step > 1) {
    const half = step / 2;
    for (let i = half; i < n; i += step) ys[i] = (ys[i - half]! + ys[i + half]!) / 2 + (r() - 0.5) * amp;
    step = half;
    amp *= 0.55;
  }
  const pts = ys.map((y, i) => `${((i / n) * 1000).toFixed(1)} ${Math.max(8, y).toFixed(1)}`);
  return { fill: `M0 400 L${pts.join(' L')} L1000 400 Z`, line: `M${pts.join(' L')}` };
}

const MOUNTAINS = [
  { ...ridge(11, 140, 300), top: '#A79CC4', bottom: '#8E86B2', rim: 0.7 },
  { ...ridge(23, 200, 240), top: '#6F6A9E', bottom: '#5A5888', rim: 0.5 },
  { ...ridge(37, 255, 190), top: '#3E4772', bottom: '#2E3758', rim: 0.32 },
  { ...ridge(41, 305, 140), top: '#1F3A3C', bottom: '#162B2C', rim: 0.18 },
  { ...ridge(53, 350, 90), top: '#0E241E', bottom: '#081812', rim: 0 },
];

const STARS = (() => {
  const r = rng(7);
  return Array.from({ length: 46 }, () => ({ x: r(), y: r() * 0.55, s: 1 + r() * 1.8, o: 0.4 + r() * 0.6 }));
})();

/** The city behind the citadel: blocks, a few minarets and domes, on a 1000 by 200 box. */
const CITY = (() => {
  const r = rng(91);
  let d = '';
  let x = 0;
  while (x < 1000) {
    const w = 14 + r() * 30;
    const h = 30 + r() * 60;
    d += `M${x.toFixed(1)} 200 V${(200 - h).toFixed(1)} H${(x + w).toFixed(1)} V200 Z `;
    x += w + r() * 4;
  }
  for (const mx of [120, 335, 690, 905]) {
    d += `M${mx} 200 V60 h6 V200 Z M${mx + 3} 46 l5 14 h-10 Z `;
  }
  for (const [cx, rr] of [[230, 26], [770, 34]] as const) {
    d += `M${cx - rr} 140 A${rr} ${rr} 0 0 1 ${cx + rr} 140 V200 H${cx - rr} Z `;
  }
  return d;
})();

/** Erbil Citadel on a 1000 by 340 box: the mound, the ring of house walls and windows, the main gate. */
const CITADEL = (() => {
  const r = rng(5);
  const top = (x: number) => 150 + 16 * ((x - 500) / 380) ** 2;
  const foot = (x: number) => 226 + 10 * ((x - 500) / 380) ** 2;
  const walls: { d: string; fill: string }[] = [];
  const windows: { x: number; y: number; glow: number }[] = [];
  let x = 132;
  while (x < 868) {
    const w = 24 + r() * 26;
    const x2 = Math.min(868, x + w);
    if (Math.abs((x + x2) / 2 - 500) > 46) {
      const t1 = top(x) - r() * 16;
      const shade = Math.abs((x - 500) / 380);
      const fill = r() > 0.5 ? (shade > 0.7 ? '#C98D55' : '#E0AE73') : shade > 0.7 ? '#BD8350' : '#D6A068';
      walls.push({ d: `M${x.toFixed(1)} ${foot(x).toFixed(1)} V${t1.toFixed(1)} H${x2.toFixed(1)} V${foot(x2).toFixed(1)} Z`, fill });
      const n = Math.floor((x2 - x) / 12);
      for (let k = 0; k < n; k++) if (r() > 0.45) windows.push({ x: x + 5 + k * 12, y: t1 + 10 + r() * 14, glow: r() });
      // A darker buttress between houses.
      walls.push({ d: `M${(x2 - 3).toFixed(1)} ${foot(x2).toFixed(1)} V${(t1 + 6).toFixed(1)} h3 V${foot(x2).toFixed(1)} Z`, fill: 'rgba(90,50,20,0.28)' });
    }
    x = x2;
  }
  return { walls, windows };
})();

/* ---------- Pieces ---------- */

/**
 * A waving flag made of thin vertical slices. Each slice rises and falls a little after the one before
 * (the wave), and darkens or brightens with the slope (the folds catching the light).
 */
function WavingFlag({ width, phase, amp, slices = 30 }: { width: number; phase: Animated.Value; amp: number; slices?: number }) {
  const h = (width * 2) / 3;
  const sw = width / slices;
  const sunSize = h * 0.42;
  const sunLeft = width / 2 - sunSize / 2;
  const steps = 8;
  const inputRange = Array.from({ length: steps + 1 }, (_, j) => j / steps);
  return (
    <View style={{ width, height: h }}>
      {Array.from({ length: slices }, (_, i) => {
        const k = i / (slices - 1);
        const a = amp * (0.12 + 0.88 * k);
        const at = (j: number) => (2 * Math.PI * j) / steps - k * Math.PI * 2.4;
        const y = inputRange.map((_, j) => a * Math.sin(at(j)));
        const dark = inputRange.map((_, j) => Math.max(0, Math.cos(at(j))) * (0.08 + 0.22 * k));
        const light = inputRange.map((_, j) => Math.max(0, -Math.cos(at(j))) * (0.04 + 0.14 * k));
        const left = i * sw;
        const hasSun = left + sw > sunLeft && left < sunLeft + sunSize;
        return (
          <Animated.View key={i} style={{ position: 'absolute', left, top: 0, width: sw + 0.8, height: h, overflow: 'hidden', transform: [{ translateY: phase.interpolate({ inputRange, outputRange: y }) }] }}>
            <View style={{ position: 'absolute', left: -left, top: 0, width, height: h }}>
              <View style={{ height: h / 3, backgroundColor: RED }} />
              <View style={{ height: h / 3, backgroundColor: '#FFFFFF' }} />
              <View style={{ height: h / 3, backgroundColor: GREEN }} />
              {hasSun ? (
                <View style={{ position: 'absolute', left: sunLeft, top: h / 2 - sunSize / 2 }}>
                  <Svg width={sunSize} height={sunSize} viewBox="0 0 24 24"><Path d={SUN} fill={GOLD} /></Svg>
                </View>
              ) : null}
            </View>
            <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000', opacity: phase.interpolate({ inputRange, outputRange: dark }) }]} />
            <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#FFF', opacity: phase.interpolate({ inputRange, outputRange: light }) }]} />
          </Animated.View>
        );
      })}
    </View>
  );
}

function Bird({ wing, size }: { wing: Animated.AnimatedInterpolation<number>; size: number }) {
  return (
    <Animated.View style={{ transform: [{ scaleY: wing }] }}>
      <Svg width={size} height={size * 0.5} viewBox="0 0 20 10"><Path d="M0 6 Q5 0 10 6 Q15 0 20 6" stroke="#1B2236" strokeWidth={1.8} fill="none" strokeLinecap="round" /></Svg>
    </Animated.View>
  );
}

/** The KHS wordmark from the logo pack (KHS, then the English and Kurdish names), revealed line by line. */
function Wordmark({ width, reveal }: { width: number; reveal: (i: number) => object }) {
  const h = (width * 176) / 262;
  const parts: [string, string][] = [[WORD_KHS, '#FFFFFF'], [WORD_EN, BRAND.reverseSub], [WORD_KU, BRAND.reverseSub]];
  return (
    <View style={{ width, height: h }} accessibilityRole="image" accessibilityLabel="KHS – Kurdistan Health System">
      {parts.map(([d, fill], i) => (
        <Animated.View key={i} style={[StyleSheet.absoluteFill, reveal(i)]}>
          <Svg width={width} height={h} viewBox="240 12 262 176"><Path d={d} fill={fill} /></Svg>
        </Animated.View>
      ))}
    </View>
  );
}

/** A full-screen layer. */
function Layer({ style, children }: { style?: object; children?: ReactNode }) {
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>{children}</Animated.View>;
}

/* ---------- The animation ---------- */

export function KurdistanIntro({ firstName, onDone }: { firstName: string; onDone: () => void }) {
  const t = useT();
  const { rtl } = useLang();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const clock = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const wave = useRef(new Animated.Value(0)).current;
  const flap = useRef(new Animated.Value(0)).current;
  const drift = useRef(new Animated.Value(0)).current;
  const done = useRef(false);

  // One continuous picture: the area behind the clock and battery takes the sky's colour instead of a
  // separate green band (Safari tints it from theme-color; the installed app's own strip is hidden).
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    let meta = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement | null;
    if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
    const m = meta;
    const before = m.content;
    const strip = document.getElementById('khs-status-bar');
    const bg = document.documentElement.style.backgroundColor;
    if (strip) strip.style.display = 'none';
    const paint = (c: string) => { m.content = c; document.documentElement.style.backgroundColor = c; document.body.style.backgroundColor = c; };
    const steps: [number, string][] = [[0, '#0A1022'], [1800, '#1A2F62'], [3900, '#2C3E7A'], [8000, '#072E1B']];
    const ids = steps.map(([ms, c]) => setTimeout(() => paint(c), ms));
    return () => {
      ids.forEach(clearTimeout);
      m.content = before;
      document.documentElement.style.backgroundColor = bg;
      document.body.style.backgroundColor = '';
      if (strip) strip.style.display = '';
    };
  }, []);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };

  useEffect(() => {
    const loops = [
      Animated.timing(clock, { toValue: TOTAL, duration: TOTAL, easing: Easing.linear, useNativeDriver: NATIVE }),
      Animated.loop(Animated.timing(spin, { toValue: 1, duration: 30000, easing: Easing.linear, useNativeDriver: NATIVE })),
      Animated.loop(Animated.timing(wave, { toValue: 1, duration: 1700, easing: Easing.linear, useNativeDriver: NATIVE })),
      Animated.loop(Animated.timing(flap, { toValue: 1, duration: 520, easing: Easing.linear, useNativeDriver: NATIVE })),
      Animated.loop(Animated.timing(drift, { toValue: 1, duration: 14000, easing: Easing.linear, useNativeDriver: NATIVE })),
    ];
    loops.forEach((l) => l.start());
    // When the animation ends it moves on by itself; Skip moves on sooner.
    const id = setTimeout(finish, TOTAL);
    return () => { loops.forEach((l) => l.stop()); clearTimeout(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ease = Easing.out(Easing.cubic);
  const at = (t0: number, t1: number, from: number, to: number, easing = ease) =>
    clock.interpolate({ inputRange: [t0, t1], outputRange: [from, to], extrapolate: 'clamp', easing });
  const lin = (t0: number, t1: number, from: number, to: number) => at(t0, t1, from, to, Easing.linear);
  const window4 = (a: number, b: number, c: number, d: number, peak = 1) =>
    clock.interpolate({ inputRange: [a, b, c, d], outputRange: [0, peak, peak, 0], extrapolate: 'clamp' });
  const textIn = (t0: number, t1?: number) => ({
    opacity: t1 ? window4(t0, t0 + 900, t1 - 500, t1) : at(t0, t0 + 900, 0, 1),
    transform: [{ translateY: at(t0, t0 + 1100, 16, 0) }],
  });
  const spinDeg = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const wing = flap.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, -0.35, 1] });

  const wide = W >= 768;
  const big = wide ? 1.4 : 1;
  const short = Math.min(W, H);
  const shadow = { textShadowColor: 'rgba(0,0,0,.35)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 14 };
  const textTop = insets.top + Math.max(96, H * 0.16);

  // Scene sizes.
  const mountH = H * 0.56;
  const sunSize = Math.min(short * 0.36, 300);
  const citadelW = Math.min(W * (wide ? 0.78 : 1.18), 1100);
  const citadelH = (citadelW * 340) / 1000;
  const groundH = H * 0.2;
  // Scene 3: the symbol's centre and size, the ribbons, the flash and the beams.
  const S = Math.min(short * 0.42, 220);
  const cy = Math.max(insets.top + 110 + S / 2, H * 0.36);
  const ribbonH = Math.min(H * 0.045, 34);
  const ribbonGap = ribbonH * 0.45;
  const flash = short * 1.5;
  const halo = S * 3.2;
  const beam = Math.hypot(W, H) * 1.3;

  const birds = useMemo(() => [
    { y: 0.3, s: 18, t0: 900, d: 4200, dy: -16 },
    { y: 0.34, s: 14, t0: 1100, d: 4400, dy: -10 },
    { y: 0.27, s: 12, t0: 1300, d: 4000, dy: -20 },
    { y: 0.32, s: 10, t0: 1500, d: 4600, dy: -8 },
  ], []);
  const burst = useMemo(() => {
    const r = rng(77);
    return Array.from({ length: 40 }, (_, i) => {
      const ang = (i / 40) * Math.PI * 2 + r() * 0.3;
      const dist = short * (0.22 + r() * 0.42);
      return { x: Math.cos(ang) * dist, y: Math.sin(ang) * dist + r() * 40, s: 2 + r() * 4, d: 1300 + r() * 1300, c: r() > 0.3 ? '#FFD86B' : '#FFFFFF' };
    });
  }, [short]);

  const sceneOpacity = (i: number) => {
    const s = SHOTS[i]!;
    if (i === 0) return clock.interpolate({ inputRange: [0, 600, s.to, s.to + 1], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' });
    if (i === SHOTS.length - 1) return lin(s.from, s.from + FADE, 0, 1);
    return clock.interpolate({ inputRange: [s.from, s.from + FADE, s.to, s.to + 1], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' });
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#070B1A', overflow: 'hidden' }}>
      {/* ---------- 1. Dawn over the mountains ---------- */}
      <Layer style={{ opacity: sceneOpacity(0), transform: [{ scale: lin(0, 4700, 1, 1.07) }] }}>
        <LinearGradient colors={['#070B1A', '#16213F', '#3A3560']} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
        <Layer style={{ opacity: at(200, 3400, 0, 1, Easing.inOut(Easing.quad)) }}>
          <LinearGradient colors={['#1F3B73', '#6A5E9E', '#F2925A', '#FFD38A']} locations={[0, 0.42, 0.74, 0.92]} style={StyleSheet.absoluteFill} />
        </Layer>
        {/* Stars fade as the sky lightens. */}
        <Layer style={{ opacity: at(300, 2800, 1, 0, Easing.in(Easing.quad)) }}>
          {STARS.map((s, i) => (
            <View key={i} style={{ position: 'absolute', left: s.x * W, top: s.y * H, width: s.s, height: s.s, borderRadius: s.s, backgroundColor: '#FFFFFF', opacity: s.o }} />
          ))}
        </Layer>
        {/* The sun rises behind the ridges, with a soft glow and the 21 rays turning slowly. */}
        <Animated.View style={{ position: 'absolute', left: W / 2 - sunSize * 1.5, top: H - mountH - sunSize * 0.9, width: sunSize * 3, height: sunSize * 3, alignItems: 'center', justifyContent: 'center', transform: [{ translateY: at(200, 3900, sunSize * 1.1, 0) }] }}>
          <Svg width={sunSize * 3} height={sunSize * 3} viewBox="0 0 300 300" style={StyleSheet.absoluteFill}>
            <Defs>
              <RadialGradient id="glow" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#FFE7A3" stopOpacity="0.9" /><Stop offset="0.35" stopColor="#FFB45C" stopOpacity="0.35" /><Stop offset="1" stopColor="#FF8A3D" stopOpacity="0" /></RadialGradient>
              <RadialGradient id="disc" cx="45%" cy="40%" r="60%"><Stop offset="0" stopColor="#FFF6D6" /><Stop offset="0.6" stopColor="#FFD36B" /><Stop offset="1" stopColor="#FDB913" /></RadialGradient>
            </Defs>
            <Circle cx={150} cy={150} r={150} fill="url(#glow)" />
            <Circle cx={150} cy={150} r={34} fill="url(#disc)" />
          </Svg>
          <Animated.View style={{ opacity: 0.35, transform: [{ rotate: spinDeg }] }}>
            <Svg width={sunSize * 1.15} height={sunSize * 1.15} viewBox="0 0 24 24"><Path d={SUN} fill="#FFE29A" /></Svg>
          </Animated.View>
        </Animated.View>
        {/* Five ridges, far to near; nearer ones move more as the camera pushes in. */}
        {MOUNTAINS.map((m, i) => (
          <Animated.View key={i} style={{ position: 'absolute', left: -W * 0.06, right: -W * 0.06, bottom: 0, height: mountH, transform: [{ translateY: lin(0, 4700, i * 4, -i * 6) }, { scale: lin(0, 4700, 1, 1 + i * 0.025) }] }}>
            <Svg width="100%" height="100%" viewBox="0 0 1000 400" preserveAspectRatio="none">
              <Defs>
                <SvgLinear id={`m${i}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={m.top} /><Stop offset="1" stopColor={m.bottom} /></SvgLinear>
              </Defs>
              <Path d={m.fill} fill={`url(#m${i})`} />
              {m.rim ? <Path d={m.line} stroke="#FFC98E" strokeOpacity={m.rim} strokeWidth={1.4} fill="none" /> : null}
            </Svg>
          </Animated.View>
        ))}
        {/* Mist lying between the ridges: soft on every edge, breathing slowly. */}
        <Animated.View style={{ position: 'absolute', left: 0, right: 0, bottom: mountH * 0.26, height: mountH * 0.3, opacity: drift.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.22, 0.36, 0.22] }) }}>
          <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
            <Defs><RadialGradient id="mist" cx="50%" cy="50%" rx="60%" ry="50%"><Stop offset="0" stopColor="#FFE9DA" stopOpacity="0.9" /><Stop offset="1" stopColor="#FFE9DA" stopOpacity="0" /></RadialGradient></Defs>
            <Rect x={-20} y={0} width={140} height={100} fill="url(#mist)" />
          </Svg>
        </Animated.View>
        {/* Birds crossing the dawn sky. */}
        {birds.map((b, i) => (
          <Animated.View key={i} style={{ position: 'absolute', left: 0, top: H * b.y, transform: [{ translateX: lin(b.t0, b.t0 + b.d, rtl ? W + 40 : -40, rtl ? -40 : W + 40) }, { translateY: lin(b.t0, b.t0 + b.d, 0, b.dy) }] }}>
            <Bird wing={wing} size={b.s} />
          </Animated.View>
        ))}
      </Layer>

      {/* ---------- 2. Erbil Citadel at golden hour ---------- */}
      <Layer style={{ opacity: sceneOpacity(1), transform: [{ scale: lin(3900, 8300, 1.1, 1) }] }}>
        <LinearGradient colors={['#2C3E7A', '#B35E6C', '#F59A55', '#FFD08A']} locations={[0, 0.38, 0.7, 0.9]} style={StyleSheet.absoluteFill} />
        {/* A low evening sun behind the city. */}
        <Animated.View style={{ position: 'absolute', left: W * 0.66 - sunSize, top: H - groundH - citadelH * 0.95 - sunSize, width: sunSize * 2, height: sunSize * 2, transform: [{ translateY: lin(3900, 8300, -10, 26) }] }}>
          <Svg width="100%" height="100%" viewBox="0 0 200 200">
            <Defs>
              <RadialGradient id="eg" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#FFF0C2" stopOpacity="1" /><Stop offset="0.22" stopColor="#FFD27A" stopOpacity="0.9" /><Stop offset="0.5" stopColor="#FFA857" stopOpacity="0.25" /><Stop offset="1" stopColor="#FF8A3D" stopOpacity="0" /></RadialGradient>
            </Defs>
            <Circle cx={100} cy={100} r={100} fill="url(#eg)" />
          </Svg>
        </Animated.View>
        {/* The city behind, in the haze. */}
        <Animated.View style={{ position: 'absolute', left: -W * 0.1, right: -W * 0.1, bottom: groundH + citadelH * 0.18, height: Math.max(90, citadelH * 0.62), opacity: 0.55, transform: [{ translateX: lin(3900, 8300, -12, 12) }] }}>
          <Svg width="100%" height="100%" viewBox="0 0 1000 200" preserveAspectRatio="xMidYMax slice"><Path d={CITY} fill="#8E4F63" /></Svg>
        </Animated.View>
        {/* Ground. */}
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: groundH + 4 }}>
          <LinearGradient colors={['#6B3E2E', '#2A1A1A']} style={StyleSheet.absoluteFill} />
        </View>
        {/* The citadel. */}
        <Animated.View style={{ position: 'absolute', left: (W - citadelW) / 2, bottom: groundH - 2, width: citadelW, height: citadelH, transform: [{ translateY: at(3900, 5200, 30, 0) }] }}>
          <Svg width={citadelW} height={citadelH} viewBox="0 0 1000 340">
            <Defs>
              <SvgLinear id="mound" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#D49A62" /><Stop offset="1" stopColor="#8A5534" /></SvgLinear>
              <SvgLinear id="gate" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#C88A52" /><Stop offset="0.5" stopColor="#EDBE84" /><Stop offset="1" stopColor="#C88A52" /></SvgLinear>
            </Defs>
            <Path d="M30 340 C70 300 100 240 140 222 L860 222 C900 240 930 300 970 340 Z" fill="url(#mound)" />
            <Path d="M455 340 L478 232 L522 232 L545 340 Z" fill="#E6B57C" opacity={0.85} />
            {CITADEL.walls.map((w, i) => <Path key={i} d={w.d} fill={w.fill} />)}
            {CITADEL.windows.map((w, i) => <Rect key={i} x={w.x} y={w.y} width={4} height={7} rx={1} fill="#5A3A22" />)}
            {/* The main gate. */}
            <Path d="M448 232 V98 h12 v-10 h10 v10 h12 v-10 h10 v10 h12 v-10 h10 v10 h12 V232 Z" fill="url(#gate)" />
            <Path d="M478 232 V168 a22 22 0 0 1 44 0 V232 Z" fill="#4A2C16" />
            <Path d="M486 150 h28 v6 h-28z" fill="#B97C46" />
            <Rect x={420} y={140} width={30} height={92} fill="#D9A46C" />
            <Rect x={550} y={140} width={30} height={92} fill="#D9A46C" />
            <Rect x={499} y={30} width={2.4} height={60} fill="#EADBC0" />
          </Svg>
          {/* Windows lighting up one by one as evening falls. */}
          {CITADEL.windows.filter((w) => w.glow > 0.55).map((w, i) => (
            <Animated.View key={i} style={{ position: 'absolute', left: (w.x / 1000) * citadelW, top: (w.y / 340) * citadelH, width: Math.max(2, (4 / 1000) * citadelW), height: Math.max(3, (7 / 340) * citadelH), borderRadius: 1, backgroundColor: '#FFD27A', opacity: at(5600 + w.glow * 2200, 6200 + w.glow * 2200, 0, 1) }} />
          ))}
          {/* The flag on the gate. */}
          <View style={{ position: 'absolute', left: (501.5 / 1000) * citadelW, top: (31 / 340) * citadelH }}>
            <WavingFlag width={citadelW * 0.07} phase={wave} amp={citadelW * 0.004} slices={10} />
          </View>
        </Animated.View>
        {/* Foreground trees in silhouette at the corners. */}
        {[0, 1].map((side) => (
          <View key={side} pointerEvents="none" style={{ position: 'absolute', bottom: 0, [side ? 'right' : 'left']: -short * 0.06, width: short * 0.42, height: short * 0.36, transform: [{ scaleX: side ? -1 : 1 }] }}>
            <Svg width="100%" height="100%" viewBox="0 0 120 100">
              <G fill="#1A1010">
                <Circle cx={34} cy={46} r={26} /><Circle cx={62} cy={36} r={22} /><Circle cx={14} cy={32} r={18} /><Circle cx={84} cy={54} r={16} />
                <Rect x={44} y={50} width={7} height={50} /><Rect x={0} y={92} width={120} height={8} />
              </G>
            </Svg>
          </View>
        ))}
        {/* Birds heading home. */}
        {birds.slice(0, 3).map((b, i) => (
          <Animated.View key={i} style={{ position: 'absolute', left: 0, top: H * (b.y - 0.05), transform: [{ translateX: lin(4400 + i * 300, 8400 + i * 300, rtl ? -40 : W + 40, rtl ? W + 40 : -40) }] }}>
            <Bird wing={wing} size={b.s * 0.85} />
          </Animated.View>
        ))}
      </Layer>

      {/* ---------- 3. The flag's colours become light, then the KHS symbol bursts out of it ---------- */}
      <Layer style={{ opacity: sceneOpacity(2) }}>
        <LinearGradient colors={['#04160C', '#0B4A2B', '#0F7B42']} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
        {/* Darkness before the burst; it lifts as the light breaks. */}
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#020A06', opacity: at(9450, 10300, 0.62, 0) }]} />
        {/* Slow beams of sunlight turning behind the symbol. */}
        <Animated.View style={{ position: 'absolute', left: W / 2 - beam / 2, top: cy - beam / 2, width: beam, height: beam, opacity: at(9550, 10700, 0, 0.55), transform: [{ rotate: spinDeg }] }}>
          <Svg width={beam} height={beam} viewBox="-100 -100 200 200">
            <Defs>
              <RadialGradient id="bm" cx="0" cy="0" r="100" gradientUnits="userSpaceOnUse">
                <Stop offset="0" stopColor="#FFE08A" stopOpacity="0.55" /><Stop offset="0.5" stopColor="#FDB913" stopOpacity="0.12" /><Stop offset="1" stopColor="#FDB913" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            {BEAMS.map((d, i) => <Path key={i} d={d} fill="url(#bm)" />)}
          </Svg>
        </Animated.View>
        {/* Soft gold halo. */}
        <Animated.View style={{ position: 'absolute', left: W / 2 - halo / 2, top: cy - halo / 2, width: halo, height: halo, opacity: at(9500, 10200, 0, 1) }}>
          <Svg width={halo} height={halo} viewBox="0 0 100 100">
            <Defs><RadialGradient id="hl" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#FDB913" stopOpacity="0.38" /><Stop offset="0.45" stopColor="#FDB913" stopOpacity="0.1" /><Stop offset="1" stopColor="#FDB913" stopOpacity="0" /></RadialGradient></Defs>
            <Circle cx={50} cy={50} r={50} fill="url(#hl)" />
          </Svg>
        </Animated.View>

        {/* Three ribbons of light in the flag's colours rush in, then fold into one point. */}
        <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: cy - ribbonH * 1.5 - ribbonGap, opacity: at(9480, 9560, 1, 0), transform: [{ scaleY: at(9020, 9300, 1, 0.03, Easing.in(Easing.cubic)) }, { scaleX: at(9260, 9500, 1, 0, Easing.in(Easing.cubic)) }] }}>
          {RIBBONS.map((c, i) => (
            <Animated.View key={c} style={{ height: ribbonH, marginTop: i ? ribbonGap : 0, transform: [{ translateX: at(7950 + i * 130, 8700 + i * 130, (i % 2 ? 1 : -1) * W * 1.3, 0, Easing.out(Easing.exp)) }] }}>
              <LinearGradient colors={['rgba(255,255,255,0)', c, c, '#FFFFFF', c, 'rgba(255,255,255,0)']} locations={[0, 0.16, 0.45, 0.5, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={{ flex: 1, borderRadius: ribbonH / 2, opacity: 0.95 }} />
              {/* The bright edge racing across each ribbon. */}
              <Animated.View style={{ position: 'absolute', top: 0, bottom: 0, width: W * 0.35, left: 0, transform: [{ translateX: lin(8500 + i * 90, 9050 + i * 90, -W * 0.4, W * 1.05) }] }}>
                <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.85)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1, borderRadius: ribbonH / 2 }} />
              </Animated.View>
            </Animated.View>
          ))}
        </Animated.View>

        {/* The point of light, then the flash. */}
        <Animated.View style={{ position: 'absolute', left: W / 2 - flash / 2, top: cy - flash / 2, width: flash, height: flash, opacity: window4(9300, 9500, 9560, 10200), transform: [{ scale: at(9300, 9700, 0.04, 1, Easing.out(Easing.cubic)) }] }}>
          <Svg width={flash} height={flash} viewBox="0 0 100 100">
            <Defs><RadialGradient id="fl" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#FFFFFF" stopOpacity="1" /><Stop offset="0.18" stopColor="#FFF4C8" stopOpacity="0.9" /><Stop offset="0.45" stopColor="#FDB913" stopOpacity="0.35" /><Stop offset="1" stopColor="#FDB913" stopOpacity="0" /></RadialGradient></Defs>
            <Circle cx={50} cy={50} r={50} fill="url(#fl)" />
          </Svg>
        </Animated.View>
        {/* Shockwaves. */}
        {[0, 1].map((i) => (
          <Animated.View key={i} style={{ position: 'absolute', left: W / 2 - S / 2, top: cy - S / 2, width: S, height: S, borderRadius: S / 2, borderWidth: i ? 1.5 : 3, borderColor: i ? 'rgba(255,255,255,0.9)' : GOLD,
            opacity: clock.interpolate({ inputRange: [9519 + i * 160, 9520 + i * 160, 10500 + i * 160], outputRange: [0, 0.95, 0], extrapolate: 'clamp' }), transform: [{ scale: at(9520 + i * 160, 10500 + i * 160, 0.45, 3.4, Easing.out(Easing.cubic)) }] }} />
        ))}
        {/* Gold sparks thrown out by the burst. */}
        {burst.map((p, i) => (
          <Animated.View key={i} style={{ position: 'absolute', left: W / 2 - p.s / 2, top: cy - p.s / 2, width: p.s, height: p.s, borderRadius: p.s, backgroundColor: p.c,
            opacity: window4(9520, 9600, 9520 + p.d * 0.55, 9520 + p.d, 1),
            transform: [{ translateX: at(9520, 9520 + p.d, 0, p.x, Easing.out(Easing.cubic)) }, { translateY: at(9520, 9520 + p.d, 0, p.y, Easing.out(Easing.quad)) }] }} />
        ))}

        {/* The KHS symbol: rays shoot out one by one around the sun, the disc and the plus land. */}
        <Animated.View style={{ position: 'absolute', left: W / 2 - S / 2, top: cy - S / 2, width: S, height: S, transform: [{ scale: lin(9500, TOTAL, 0.97, 1.03) }] }}>
          {RAY_LIST.map((d, i) => (
            <Animated.View key={i} style={[StyleSheet.absoluteFill, { opacity: at(9560 + i * 34, 9760 + i * 34, 0, 1), transform: [{ scale: at(9560 + i * 34, 10060 + i * 34, 0.35, 1, Easing.out(Easing.back(2.2))) }] }]}>
              <Svg width={S} height={S} viewBox="0 0 200 200"><Path d={d} fill={GOLD} /></Svg>
            </Animated.View>
          ))}
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: at(9480, 9620, 0, 1), transform: [{ scale: at(9480, 9950, 0.2, 1, Easing.out(Easing.back(1.8))) }] }]}>
            <Svg width={S} height={S} viewBox="0 0 200 200"><Circle cx={100} cy={100} r={54} fill={GOLD} /></Svg>
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: at(9800, 9950, 0, 1), transform: [{ scale: at(9800, 10250, 0.3, 1, Easing.out(Easing.back(2.4))) }] }]}>
            <Svg width={S} height={S} viewBox="0 0 200 200"><Path d={PLUS} fill={BRAND.forest} /></Svg>
          </Animated.View>
          {/* A shine sweeping across the sun. */}
          <View style={{ position: 'absolute', left: S * 0.23, top: S * 0.23, width: S * 0.54, height: S * 0.54, borderRadius: S * 0.27, overflow: 'hidden' }}>
            <Animated.View style={{ position: 'absolute', top: -S * 0.2, width: S * 0.22, height: S * 0.94, transform: [{ translateX: at(10500, 11150, -S * 0.3, S * 0.75, Easing.inOut(Easing.cubic)) }, { rotate: '20deg' }] }}>
              <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.75)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
            </Animated.View>
          </View>
        </Animated.View>

        {/* The wordmark and the slogan. */}
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: cy + S / 2 + 26 * big, alignItems: 'center', paddingHorizontal: 28 }}>
          <Wordmark width={210 * big} reveal={(i) => ({ opacity: at(10250 + i * 200, 10850 + i * 200, 0, 1), transform: [{ translateY: at(10250 + i * 200, 10950 + i * 200, 20, 0) }] })} />
          <Animated.View style={[{ marginTop: 24 * big, alignItems: 'center' }, textIn(11000)]}>
            <Animated.View style={{ width: 56, height: 3, borderRadius: 2, backgroundColor: GOLD, marginBottom: 14, transform: [{ scaleX: at(11000, 11700, 0, 1) }] }} />
            <Text variant="h2" color={colors.white} align="center" style={[{ fontSize: 22 * big, lineHeight: 32 * big }, shadow]}>{t('brand.slogan')}</Text>
          </Animated.View>
        </View>
      </Layer>

      {/* ---------- Words for scenes 1 and 2, high in the sky ---------- */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: textTop, alignItems: 'center', paddingHorizontal: 28, gap: 10 }}>
        <Animated.View style={textIn(800, 3900)}>
          <Text variant="display" color={colors.white} align="center" style={[{ fontSize: 34 * big, lineHeight: 44 * big }, shadow]}>
            {firstName ? t('intro.hello', { name: firstName }) : t('intro.helloNoName')}
          </Text>
        </Animated.View>
        <Animated.View style={textIn(1500, 3900)}>
          <Text variant="title" color="rgba(255,255,255,.92)" align="center" style={[{ fontSize: 17 * big, lineHeight: 26 * big }, shadow]}>{t('intro.mountains')}</Text>
        </Animated.View>
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: textTop, alignItems: 'center', paddingHorizontal: 28, gap: 10 }}>
        <Animated.View style={textIn(4600, 7900)}>
          <Text variant="display" color={colors.white} align="center" style={[{ fontSize: 34 * big, lineHeight: 44 * big }, shadow]}>{t('intro.citadel')}</Text>
        </Animated.View>
        <Animated.View style={[{ alignItems: 'center', gap: 12 }, textIn(5100, 7900)]}>
          <View style={{ width: 44, height: 3, borderRadius: 2, backgroundColor: GOLD }} />
          <Text variant="title" color="rgba(255,255,255,.92)" align="center" style={[{ fontSize: 16 * big, lineHeight: 24 * big }, shadow]}>{t('intro.citadelNote')}</Text>
        </Animated.View>
      </View>

      {/* ---------- Top: progress and Skip ---------- */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: insets.top + 12, paddingHorizontal: wide ? 56 : 16, gap: 14 }}>
        <View pointerEvents="none" style={{ height: 3, borderRadius: 2, maxWidth: 520, width: '100%', alignSelf: 'center', backgroundColor: 'rgba(255,255,255,.3)', overflow: 'hidden' }}>
          <Animated.View style={{ height: 3, width: '100%', backgroundColor: colors.white, transformOrigin: rtl ? 'right' : 'left', transform: [{ scaleX: lin(0, TOTAL, 0, 1) }] } as object} />
        </View>
        <Pressable onPress={finish} accessibilityRole="button" accessibilityLabel={t('intro.skip')}
          style={({ pressed }) => ({ alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 16, borderRadius: 19, backgroundColor: pressed ? 'rgba(0,0,0,.5)' : 'rgba(0,0,0,.28)', borderWidth: 1, borderColor: 'rgba(255,255,255,.35)' })}>
          <Text variant="smallStrong" color={colors.white}>{t('intro.skip')}</Text>
          <Icon name="forward" size={16} color={colors.white} strokeWidth={2.6} />
        </Pressable>
      </View>
    </View>
  );
}
