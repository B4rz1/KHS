import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, type ImageSourcePropType, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useLang, useT } from '@/lib/i18n';
import { colors, Icon, Text } from '@/ui';

/**
 * The Kurdistan welcome film after sign-in (about 11 seconds), made from real, freely licensed photographs
 * (see assets/intro/CREDITS.md) with slow camera moves and crossfades:
 * 1. sunrise over the mountains of Kurdistan, "Welcome back, <first name>";
 * 2. Erbil Citadel from the air;
 * 3. the Kurdistan flag, then the KHS title and "Your health, your Kurdistan".
 * Three segments at the top show progress. "Skip" is always there, a tap anywhere moves on,
 * and the film moves on by itself when it ends. It can be turned off in Profile.
 */

const TOTAL = 12200;
const NATIVE = Platform.OS !== 'web';
const GOLD = '#FDB913';

// Shots: when each is on screen (ms); neighbours overlap for the crossfade.
const SHOTS = [
  { from: 0, to: 4000 },
  { from: 3600, to: 7600 },
  { from: 7200, to: TOTAL },
] as const;
const FADE = 800;

const PHOTOS = {
  mountains: { src: require('../../assets/intro/mountains.jpg') as ImageSourcePropType, aspect: 1600 / 1200, focus: { x: 0.57, y: 0.6 }, credit: 'Srood Kovli, CC BY 4.0' },
  citadel: { src: require('../../assets/intro/citadel.jpg') as ImageSourcePropType, aspect: 1450 / 900, focus: { x: 0.52, y: 0.66 }, credit: 'jan kurdistani, CC BY-SA 2.0' },
  flagArch: { src: require('../../assets/intro/flag-arch.jpg') as ImageSourcePropType, aspect: 1200 / 1800, focus: { x: 0.52, y: 0.5 }, credit: 'Zwiebackgesicht, CC BY-SA 4.0' },
  flagSky: { src: require('../../assets/intro/flag-sky.jpg') as ImageSourcePropType, aspect: 1600 / 1196, focus: { x: 0.6, y: 0.48 }, credit: 'Sarchia Khursheed, CC BY-SA 4.0' },
};
type Photo = (typeof PHOTOS)[keyof typeof PHOTOS];
type Anim = Animated.AnimatedInterpolation<number>;

// The 21-ray Kurdistan sun, on a 24 by 24 box.
const SUN = 'M12.00 2.00 L12.92 5.87 L14.95 2.44 L14.69 6.41 L17.63 3.74 L16.22 7.46 L19.82 5.77 L17.37 8.90 L21.31 8.35 L18.04 10.62 L21.97 11.25 L18.18 12.46 L21.75 14.23 L17.77 14.27 L20.66 17.00 L16.85 15.87 L18.80 19.33 L15.49 17.12 L16.34 21.01 L13.83 17.92 L13.49 21.89 L12.00 18.20 L10.51 21.89 L10.17 17.92 L7.66 21.01 L8.51 17.12 L5.20 19.33 L7.15 15.87 L3.34 17.00 L6.23 14.27 L2.25 14.23 L5.82 12.46 L2.03 11.25 L5.96 10.62 L2.69 8.35 L6.63 8.90 L4.18 5.77 L7.78 7.46 L6.37 3.74 L9.31 6.41 L9.05 2.44 L11.08 5.87Z';

/** A photo that covers the screen around a focal point, with a slow camera move (scale and drift). */
function Shot({ photo, W, H, opacity, scale, tx, ty, onLoad }: {
  photo: Photo; W: number; H: number; opacity: Anim; scale: Anim; tx: Anim; ty: Anim; onLoad: () => void;
}) {
  const wider = W / H > photo.aspect;
  const rw = wider ? W : H * photo.aspect;
  const rh = wider ? W / photo.aspect : H;
  const left = Math.min(0, Math.max(W - rw, W / 2 - photo.focus.x * rw));
  const top = Math.min(0, Math.max(H - rh, H / 2 - photo.focus.y * rh));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity, transform: [{ translateX: tx }, { translateY: ty }, { scale }] }]}>
      <Image source={photo.src} onLoad={onLoad} onError={onLoad} resizeMode="cover" style={{ position: 'absolute', left, top, width: rw, height: rh }} />
    </Animated.View>
  );
}

export function KurdistanIntro({ firstName, onDone }: { firstName: string; onDone: () => void }) {
  const t = useT();
  const { rtl } = useLang();
  const origin = rtl ? 'right' : 'left';
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const clock = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const done = useRef(false);
  const [loaded, setLoaded] = useState(0);
  const [ready, setReady] = useState(false);
  const tall = H / W > 1.2;
  const shots = [PHOTOS.mountains, PHOTOS.citadel, tall ? PHOTOS.flagArch : PHOTOS.flagSky];
  const onLoad = () => setLoaded((n) => n + 1);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };

  // Start once the three photos are in (or after 2.5 s, whichever comes first), so nothing pops in half-drawn.
  useEffect(() => { if (loaded >= 3) setReady(true); }, [loaded]);
  useEffect(() => { const id = setTimeout(() => setReady(true), 2500); return () => clearTimeout(id); }, []);

  useEffect(() => {
    if (!ready) return;
    const main = Animated.timing(clock, { toValue: TOTAL, duration: TOTAL, easing: Easing.linear, useNativeDriver: NATIVE });
    main.start();
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 24000, easing: Easing.linear, useNativeDriver: NATIVE }));
    loop.start();
    // When the film ends it moves on by itself; a tap anywhere moves on sooner.
    const id = setTimeout(finish, TOTAL);
    return () => { main.stop(); loop.stop(); clearTimeout(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, clock, spin]);

  /** A value that moves from `from` to `to` between two moments (ms) and holds after. */
  const at = (t0: number, t1: number, from: number, to: number, easing = Easing.out(Easing.cubic)) =>
    clock.interpolate({ inputRange: [t0, t1], outputRange: [from, to], extrapolate: 'clamp', easing });
  const lin = (t0: number, t1: number, from: number, to: number) => at(t0, t1, from, to, Easing.linear);
  const shotOpacity = (i: number) => {
    const s = SHOTS[i]!;
    // Each shot fades in over the one before, which stays fully lit underneath (no dip to black).
    if (i === 0) return clock.interpolate({ inputRange: [0, 1200, s.to, s.to + 1], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' });
    if (i === SHOTS.length - 1) return lin(s.from, s.from + FADE, 0, 1);
    return clock.interpolate({ inputRange: [s.from, s.from + FADE, s.to, s.to + 1], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' });
  };
  /** Text that rises in at t0, and fades out at t1 (if given). */
  const textIn = (t0: number, t1?: number) => ({
    opacity: t1 ? clock.interpolate({ inputRange: [t0, t0 + 900, t1 - 500, t1], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' }) : at(t0, t0 + 900, 0, 1),
    transform: [{ translateY: at(t0, t0 + 1100, 18, 0) }],
  });

  const wide = W >= 768;
  const big = wide ? 1.45 : 1;
  const d = Math.max(W, H);
  const side = wide ? 56 : 28;
  const shadow = { textShadowColor: 'rgba(0,0,0,.45)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 18 };

  // Light sweeping across at each cut.
  const sweep = (t0: number) => ({
    opacity: clock.interpolate({ inputRange: [t0 - 500, t0, t0 + 600], outputRange: [0, 0.55, 0], extrapolate: 'clamp' }),
    transform: [{ translateX: lin(t0 - 500, t0 + 600, -W * 0.9, W * 0.9) }, { rotate: '18deg' }],
  });
  const credit = (i: number) => {
    const s = SHOTS[i]!;
    return clock.interpolate({ inputRange: [s.from + 300, s.from + 1100, s.to - FADE, s.to - 200], outputRange: [0, 0.75, 0.75, 0], extrapolate: 'clamp' });
  };

  return (
    <Pressable onPress={finish} accessible={false} style={{ flex: 1, backgroundColor: '#000', overflow: 'hidden' }}>
      {/* 1. Sunrise over the mountains: a slow push in and drift. */}
      <Shot photo={shots[0]!} W={W} H={H} onLoad={onLoad} opacity={shotOpacity(0)}
        scale={lin(0, 4000, 1.04, 1.2)} tx={lin(0, 4000, W * 0.025, -W * 0.025)} ty={lin(0, 4000, 0, -H * 0.01)} />
      {/* The sun warms as it rises. */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: clock.interpolate({ inputRange: [0, 2400, 3600, 4000], outputRange: [0, 0.5, 0.5, 0], extrapolate: 'clamp' }) }]}>
        <LinearGradient colors={['rgba(255,170,60,0)', 'rgba(255,150,50,0.35)', 'rgba(255,120,40,0)']} locations={[0.25, 0.58, 0.9]} style={StyleSheet.absoluteFill} />
      </Animated.View>

      {/* 2. Erbil Citadel from the air: a slow pull back that reveals the city. */}
      <Shot photo={shots[1]!} W={W} H={H} onLoad={onLoad} opacity={shotOpacity(1)}
        scale={lin(3600, 7600, tall ? 1.12 : 1.34, tall ? 1.02 : 1.06)} tx={lin(3600, 7600, tall ? W * 0.32 : -W * 0.02, tall ? -W * 0.22 : W * 0.01)} ty={lin(3600, 7600, H * 0.02, 0)} />

      {/* 3. The flag: a gentle push in, then it darkens for the title. */}
      <Shot photo={shots[2]!} W={W} H={H} onLoad={onLoad} opacity={shotOpacity(2)}
        scale={lin(7200, TOTAL, 1.02, 1.18)} tx={lin(7200, TOTAL, 0, tall ? 0 : -W * 0.03)} ty={lin(7200, TOTAL, 0, -H * 0.015)} />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#04140C', opacity: at(8500, 9600, 0, tall ? 0.32 : 0.58, Easing.inOut(Easing.cubic)) }]} />

      {/* Cinematic grade: dark top and bottom so text reads, and a soft vignette at the sides. */}
      <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,.55)', 'rgba(0,0,0,0)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: Math.max(140, H * 0.22) }} />
      <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0)', 'rgba(0,0,0,.72)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: H * 0.55 }} />
      <LinearGradient pointerEvents="none" start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} colors={['rgba(0,0,0,.35)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(0,0,0,.35)']} locations={[0, 0.22, 0.78, 1]} style={StyleSheet.absoluteFill} />

      {/* Light sweeps at the cuts. */}
      {[SHOTS[1].from + 400, SHOTS[2].from + 400].map((t0) => (
        <Animated.View key={t0} pointerEvents="none" style={[{ position: 'absolute', top: -d * 0.25, left: W / 2 - d * 0.18, width: d * 0.36, height: d * 1.5 }, sweep(t0)]}>
          <LinearGradient start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} colors={['rgba(255,236,190,0)', 'rgba(255,236,190,.55)', 'rgba(255,236,190,0)']} style={StyleSheet.absoluteFill} />
        </Animated.View>
      ))}

      {/* Shot 1 words, low on the screen like a film title. */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + H * 0.14, alignItems: 'center', paddingHorizontal: 28, gap: 10 }}>
        <Animated.View style={textIn(900, 3700)}>
          <Text variant="display" color={colors.white} align="center" style={[{ fontSize: 36 * big, lineHeight: 46 * big }, shadow]}>
            {firstName ? t('intro.hello', { name: firstName }) : t('intro.helloNoName')}
          </Text>
        </Animated.View>
        <Animated.View style={textIn(1600, 3700)}>
          <Text variant="title" color="rgba(255,255,255,.92)" align="center" style={[{ fontSize: 17 * big, lineHeight: 26 * big }, shadow]}>{t('intro.mountains')}</Text>
        </Animated.View>
      </View>

      {/* Shot 2: a documentary-style place caption. */}
      <View pointerEvents="none" style={{ position: 'absolute', start: side, end: 28, bottom: insets.bottom + H * 0.14, gap: 8 }}>
        <Animated.View style={{ height: 3, width: 56 * big, backgroundColor: GOLD, borderRadius: 2, opacity: clock.interpolate({ inputRange: [4300, 4700, 7000, 7400], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' }), transformOrigin: origin, transform: [{ scaleX: at(4300, 5100, 0, 1) }] } as object} />
        <Animated.View style={textIn(4500, 7400)}>
          <Text variant="display" color={colors.white} style={[{ fontSize: 34 * big, lineHeight: 44 * big }, shadow]}>{t('intro.citadel')}</Text>
        </Animated.View>
        <Animated.View style={textIn(5000, 7400)}>
          <Text variant="title" color="rgba(255,255,255,.88)" style={[{ fontSize: 16 * big, lineHeight: 24 * big }, shadow]}>{t('intro.citadelNote')}</Text>
        </Animated.View>
      </View>

      {/* Shot 3: the title. */}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 }]}>
        <Animated.View style={{ opacity: at(8700, 9500, 0, 1), transform: [{ scale: at(8700, 9700, 0.6, 1) }, { rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
          <Svg width={64 * big} height={64 * big} viewBox="0 0 24 24"><Path d={SUN} fill={GOLD} /></Svg>
        </Animated.View>
        <Animated.View style={[{ marginTop: 14 }, textIn(9000)]}>
          <Text variant="display" color={colors.white} align="center" style={[{ fontSize: 46 * big, lineHeight: 56 * big, letterSpacing: 10 }, shadow]}>{t('brand.khs')}</Text>
        </Animated.View>
        <Animated.View style={textIn(9250)}>
          <Text variant="overline" color="rgba(255,255,255,.85)" align="center" style={[{ fontSize: 12 * big, letterSpacing: 2.5 }, shadow]}>{t('brand.system')}</Text>
        </Animated.View>
        <Animated.View style={[{ marginTop: 22 }, textIn(9600)]}>
          <Text variant="h2" color={colors.white} align="center" style={[{ fontSize: 22 * big, lineHeight: 32 * big }, shadow]}>{t('brand.slogan')}</Text>
        </Animated.View>
      </View>

      {/* Photo credits, small, in the bottom corner (the licences ask for them). */}
      {shots.map((p, i) => (
        <Animated.View key={p.credit} pointerEvents="none" style={{ position: 'absolute', start: side, bottom: insets.bottom + 14, opacity: credit(i) }}>
          <Text variant="caption" color="rgba(255,255,255,.8)" style={{ fontSize: 11, lineHeight: 15 }}>{t('intro.photo')} · {p.credit}</Text>
        </Animated.View>
      ))}

      {/* Top: three progress segments, one per shot, and Skip. */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: insets.top + 12, paddingHorizontal: wide ? 56 : 16, gap: 14 }}>
        <View pointerEvents="none" style={{ flexDirection: 'row', gap: 6, maxWidth: 520, width: '100%', alignSelf: 'center' }}>
          {SHOTS.map((s, i) => (
            <View key={i} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,.3)', overflow: 'hidden' }}>
              <Animated.View style={{ height: 3, width: '100%', backgroundColor: colors.white, transformOrigin: origin, transform: [{ scaleX: lin(i === 0 ? 0 : SHOTS[i - 1]!.to - FADE / 2, i === SHOTS.length - 1 ? TOTAL : s.to - FADE / 2, 0, 1) }] } as object} />
            </View>
          ))}
        </View>
        <Pressable onPress={finish} accessibilityRole="button" accessibilityLabel={t('intro.skip')}
          style={({ pressed }) => ({ alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 16, borderRadius: 19, backgroundColor: pressed ? 'rgba(0,0,0,.5)' : 'rgba(0,0,0,.32)', borderWidth: 1, borderColor: 'rgba(255,255,255,.35)' })}>
          <Text variant="smallStrong" color={colors.white}>{t('intro.skip')}</Text>
          <Icon name="forward" size={16} color={colors.white} strokeWidth={2.6} />
        </Pressable>
      </View>
    </Pressable>
  );
}
