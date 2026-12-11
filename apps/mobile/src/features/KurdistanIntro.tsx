import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { useT } from '@/lib/i18n';
import { colors, Icon, Text } from '@/ui';

/**
 * The Kurdistan intro after sign-in (about 10 seconds), from the original design:
 * 1. the flag's stripes sweep in, the golden sun grows and turns, "KHS" appears;
 * 2. mountains rise at sunrise, "Welcome back, <first name>";
 * 3. Erbil Citadel with the flag, "Your health, your Kurdistan".
 * A gold bar shows progress. "Skip" is always there; at the end it waits for "Tap to continue".
 * People can turn it off ("Don't show this again"), and back on in Profile.
 */

const TOTAL = 10500;
const END = 9300;
const NATIVE = Platform.OS !== 'web';

const RED = '#ED2024';
const GREEN = '#278E43';
const GOLD = '#FDB913';

// The 21-ray Kurdistan sun, on a 24 by 24 box.
const SUN = 'M12.00 2.00 L12.92 5.87 L14.95 2.44 L14.69 6.41 L17.63 3.74 L16.22 7.46 L19.82 5.77 L17.37 8.90 L21.31 8.35 L18.04 10.62 L21.97 11.25 L18.18 12.46 L21.75 14.23 L17.77 14.27 L20.66 17.00 L16.85 15.87 L18.80 19.33 L15.49 17.12 L16.34 21.01 L13.83 17.92 L13.49 21.89 L12.00 18.20 L10.51 21.89 L10.17 17.92 L7.66 21.01 L8.51 17.12 L5.20 19.33 L7.15 15.87 L3.34 17.00 L6.23 14.27 L2.25 14.23 L5.82 12.46 L2.03 11.25 L5.96 10.62 L2.69 8.35 L6.63 8.90 L4.18 5.77 L7.78 7.46 L6.37 3.74 L9.31 6.41 L9.05 2.44 L11.08 5.87Z';

function Sun({ size, spin, opacity = 1 }: { size: number; spin: Animated.Value; opacity?: number }) {
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <Animated.View style={{ width: size, height: size, opacity, transform: [{ rotate }] }}>
      <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={SUN} fill={GOLD} /></Svg>
    </Animated.View>
  );
}

export function KurdistanIntro({ firstName, onDone, onNeverAgain }: { firstName: string; onDone: () => void; onNeverAgain: (off: boolean) => void }) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const clock = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const [ended, setEnded] = useState(false);
  const [never, setNever] = useState(false);
  const done = useRef(false);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };

  useEffect(() => {
    const main = Animated.timing(clock, { toValue: TOTAL, duration: TOTAL, easing: Easing.linear, useNativeDriver: NATIVE });
    main.start();
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 16000, easing: Easing.linear, useNativeDriver: NATIVE }));
    loop.start();
    const id = setTimeout(() => {
      setEnded(true);
      Animated.loop(Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: NATIVE }),
        Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: NATIVE }),
      ])).start();
    }, END);
    return () => { main.stop(); loop.stop(); clearTimeout(id); };
  }, [clock, spin, pulse]);

  /** A value that moves from `from` to `to` between two moments (ms) and holds after. */
  const at = (t0: number, t1: number, from: number, to: number) =>
    clock.interpolate({ inputRange: [t0, t1], outputRange: [from, to], extrapolate: 'clamp', easing: Easing.out(Easing.cubic) });
  /** Fades and lifts text in at a moment. */
  const textIn = (t0: number) => ({ opacity: at(t0, t0 + 900, 0, 1), transform: [{ translateY: at(t0, t0 + 900, 12, 0) }] });

  const scene1 = clock.interpolate({ inputRange: [0, 630, 3150, 3780], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' });
  const scene2 = clock.interpolate({ inputRange: [3150, 3780, 6510, 7140], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' });
  const scene3 = clock.interpolate({ inputRange: [6510, 7140], outputRange: [0, 1], extrapolate: 'clamp' });
  const bar = clock.interpolate({ inputRange: [0, 10200], outputRange: [0, 1], extrapolate: 'clamp' });

  const short = Math.min(W, H);
  const wide = W >= 768;
  const big = wide ? 1.35 : 1;
  // Stripes sweep across: the red and green from the start side, the white from the other.
  const stripe = (t0: number) => at(t0, t0 + 1100, 0, 1);
  const sunSize1 = Math.min(short * 0.44, 260);
  const sunSize2 = Math.min(short * 0.36, 300);

  const shadow = { textShadowColor: 'rgba(0,0,0,.28)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 12 };
  const stripes = useMemo(() => [
    { color: RED, t0: 100, origin: 'flex-start' as const },
    { color: colors.white, t0: 400, origin: 'flex-end' as const },
    { color: GREEN, t0: 700, origin: 'flex-start' as const },
  ], []);

  return (
    <Pressable onPress={ended ? finish : undefined} accessible={false} style={{ flex: 1, backgroundColor: '#0A3D24', overflow: 'hidden' }}>
      {/* Scene 1: the flag forms, the sun grows, KHS appears. */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: scene1 }]}>
        {stripes.map((s) => (
          <View key={s.color} style={{ flex: 1, alignItems: s.origin, overflow: 'hidden' }}>
            <Animated.View style={{ height: '100%', width: '100%', backgroundColor: s.color, transform: [{ scaleX: stripe(s.t0) }], transformOrigin: s.origin === 'flex-start' ? 'left' : 'right' } as object} />
          </View>
        ))}
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          <Animated.View style={{ transform: [{ scale: at(1000, 2400, 0, 1) }, { rotate: clock.interpolate({ inputRange: [1000, 2400], outputRange: ['-90deg', '0deg'], extrapolate: 'clamp' }) }] }}>
            <Sun size={sunSize1} spin={spin} />
          </Animated.View>
        </View>
        <View style={{ position: 'absolute', left: 0, right: 0, top: H * (2 / 3), height: H / 3, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
          <Animated.View style={textIn(2000)}>
            <Text variant="display" color={colors.white} align="center" style={[{ fontSize: 40 * big, lineHeight: 50 * big, letterSpacing: 4 }, shadow]}>{t('brand.khs')}</Text>
          </Animated.View>
          <Animated.View style={textIn(2400)}>
            <Text variant="title" color={colors.white} align="center" style={[{ fontSize: 16 * big }, shadow]}>{t('brand.system')}</Text>
          </Animated.View>
        </View>
      </Animated.View>

      {/* Scene 2: sunrise over the mountains. */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: scene2 }]}>
        <LinearGradient colors={['#F7A541', '#F6C977', '#9FD0E6', '#7FB6D6']} locations={[0, 0.38, 0.7, 1]} style={StyleSheet.absoluteFill} />
        <Animated.View style={{ position: 'absolute', left: (W - sunSize2) / 2, top: H * 0.56 - sunSize2 / 2, transform: [{ translateY: at(3400, 6400, H * 0.12, 0) }] }}>
          <Sun size={sunSize2} spin={spin} />
        </Animated.View>
        {[
          { d: 'M0 140 L60 50 L110 100 L170 0 L230 80 L290 20 L390 120 L390 424 L0 424 Z', fill: '#6C8F7A', t0: 3600, caps: true },
          { d: 'M0 190 L80 100 L140 160 L210 70 L280 150 L340 100 L390 150 L390 424 L0 424 Z', fill: '#3E6B53', t0: 3900 },
          { d: 'M0 260 L70 200 L150 250 L240 180 L320 240 L390 210 L390 424 L0 424 Z', fill: '#1F4A35', t0: 4200 },
        ].map((m) => (
          <Animated.View key={m.fill} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: H * 0.5, opacity: at(m.t0, m.t0 + 1000, 0, 1), transform: [{ translateY: at(m.t0, m.t0 + 1000, 40, 0) }] }}>
            <Svg width="100%" height="100%" viewBox="0 0 390 424" preserveAspectRatio="none">
              <Path d={m.d} fill={m.fill} />
              {m.caps ? <Path d="M170 0 L182 18 L176 16 L190 32 L158 32 L164 18 L160 16 Z M290 20 L299 32 L294 31 L304 42 L280 42 L285 32 L281 31 Z" fill="#FFFFFF" opacity={0.85} /> : null}
            </Svg>
          </Animated.View>
        ))}
        <View style={{ position: 'absolute', left: 0, right: 0, top: H * 0.14, alignItems: 'center', gap: 8, paddingHorizontal: 24 }}>
          <Animated.View style={textIn(4000)}>
            <Text variant="display" color={colors.white} align="center" style={[{ fontSize: 30 * big, lineHeight: 42 * big }, shadow]}>{firstName ? t('intro.hello', { name: firstName }) : t('intro.helloNoName')}</Text>
          </Animated.View>
          <Animated.View style={textIn(4500)}>
            <Text variant="title" color={colors.white} align="center" style={[{ fontSize: 16 * big, lineHeight: 26 * big }, shadow]}>{t('intro.mountains')}</Text>
          </Animated.View>
        </View>
      </Animated.View>

      {/* Scene 3: Erbil Citadel and the flag. */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: scene3 }]}>
        <LinearGradient colors={['#2C5BB8', '#276F5C', '#1A4A3A']} locations={[0, 0.7, 1]} style={StyleSheet.absoluteFill} />
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: H * 0.29 - Math.min(short * 0.5, 360) * 0.3, alignItems: 'center' }}>
          <Sun size={Math.min(short * 0.5, 360)} spin={spin} opacity={0.18} />
        </View>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: H * 0.34 }}>
          <Svg width="100%" height="100%" viewBox="0 0 390 284" preserveAspectRatio="none"><Path d="M0 80 Q195 0 390 80 L390 284 L0 284 Z" fill="#0F3A2A" /></Svg>
        </View>
        {(() => {
          const cw = Math.min(W * 0.72, H * 0.55, 560);
          const ch = (cw * 128) / 270;
          return (
            <Animated.View style={{ position: 'absolute', left: (W - cw) / 2, bottom: H * 0.289 - 2, width: cw, height: ch, opacity: at(7200, 8200, 0, 1), transform: [{ translateY: at(7200, 8200, 40, 0) }] }}>
              <Svg width={cw} height={ch} viewBox="60 472 270 128">
                <Path d="M60 600 Q195 500 330 600 Z" fill="#C99A5B" />
                <Path d="M90 560 L300 560 L300 600 L90 600 Z" fill="#B8864A" />
                <Path d="M90 548 h14 v12 h-14z M120 548 h14 v12 h-14z M150 548 h14 v12 h-14z M180 548 h14 v12 h-14z M210 548 h14 v12 h-14z M240 548 h14 v12 h-14z M270 548 h14 v12 h-14z" fill="#B8864A" />
                <Path d="M180 600 v-24 a15 15 0 0 1 30 0 v24z" fill="#6E4B22" />
                <Path d="M195 560 v-82" stroke="#E8D9C0" strokeWidth={2} />
                <G>
                  <Path d="M195 478 h34 v9 h-34z" fill={RED} />
                  <Path d="M195 487 h34 v9 h-34z" fill="#FFFFFF" />
                  <Path d="M195 496 h34 v9 h-34z" fill={GREEN} />
                  <Circle cx={212} cy={491.5} r={3.2} fill={GOLD} />
                </G>
              </Svg>
            </Animated.View>
          );
        })()}
        <View style={{ position: 'absolute', left: 0, right: 0, top: H * 0.18, alignItems: 'center', gap: 10, paddingHorizontal: 24 }}>
          <Animated.View style={textIn(7000)}>
            <Text variant="display" color={colors.white} align="center" style={[{ fontSize: 30 * big, lineHeight: 42 * big }, shadow]}>{t('brand.slogan')}</Text>
          </Animated.View>
          <Animated.View style={textIn(7500)}>
            <Text variant="title" color="rgba(255,255,255,.9)" align="center" style={[{ fontSize: 15 * big }, shadow]}>{t('intro.citadel')}</Text>
          </Animated.View>
        </View>
      </Animated.View>

      {/* Skip, always there. */}
      <Pressable onPress={finish} accessibilityRole="button" accessibilityLabel={t('intro.skip')}
        style={({ pressed }) => ({ position: 'absolute', top: insets.top + 16, end: 16, flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: pressed ? 'rgba(0,0,0,.45)' : 'rgba(0,0,0,.3)', borderWidth: 1, borderColor: 'rgba(255,255,255,.35)' })}>
        <Text variant="smallStrong" color={colors.white}>{t('intro.skip')}</Text>
        <Icon name="forward" size={16} color={colors.white} strokeWidth={2.6} />
      </Pressable>

      {/* Bottom: tap to continue (at the end), progress, and "don't show again". */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 20, alignItems: 'center', gap: 16, paddingHorizontal: 32 }}>
        {ended ? (
          <Animated.View style={{ transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] }) }] }}>
            <Pressable onPress={finish} accessibilityRole="button"
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, height: 54, paddingHorizontal: 28, borderRadius: 27, backgroundColor: pressed ? '#F0F0F0' : colors.white, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } })}>
              <Text variant="bodyStrong" color={colors.primaryDeeper}>{t('intro.tapToContinue')}</Text>
              <Icon name="forward" size={18} color={colors.primaryDeeper} strokeWidth={2.6} />
            </Pressable>
          </Animated.View>
        ) : null}
        <View style={{ width: '100%', maxWidth: 420, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,.25)', overflow: 'hidden' }}>
          <Animated.View style={{ height: 4, width: '100%', backgroundColor: GOLD, transform: [{ scaleX: bar }], transformOrigin: 'left' } as object} />
        </View>
        <Pressable onPress={() => { setNever(!never); onNeverAgain(!never); }} accessibilityRole="checkbox" accessibilityState={{ checked: never }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36, paddingHorizontal: 12, borderRadius: 18, backgroundColor: 'rgba(0,0,0,.22)' }}>
          <View style={{ width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: colors.white, backgroundColor: never ? colors.white : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
            {never ? <Icon name="check" size={13} color={colors.primaryDeeper} strokeWidth={3} /> : null}
          </View>
          <Text variant="small" color={colors.white}>{t('intro.never')}</Text>
        </Pressable>
      </View>
    </Pressable>
  );
}
