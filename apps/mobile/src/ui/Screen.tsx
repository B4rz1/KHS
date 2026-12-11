import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef, type ReactNode } from 'react';
import { ActivityIndicator, Animated, Easing, Platform, Pressable, RefreshControl, ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLang, useT } from '@/lib/i18n';
import { Icon } from './Icon';
import { Stripe } from './Stripe';
import { Text } from './Text';
import { colors, shadow, transition, useLayout } from './theme';

/**
 * Page frame: plain grey-white background, optional "Back" link, page title and summary.
 * Content is limited to a readable width on tablets and computers.
 */
export function Screen({
  children, title, subtitle, back, scroll = true, stripe = false, right, contentStyle, refreshing, onRefresh, padded = true, maxWidth = 760, topInset = true,
}: {
  /** False when a header above this screen (the KHS brand bar) already sits under the iPhone status bar. */
  topInset?: boolean;
  children: ReactNode;
  title?: string;
  subtitle?: string;
  back?: boolean | (() => void);
  scroll?: boolean;
  stripe?: boolean;
  right?: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  refreshing?: boolean;
  onRefresh?: () => void;
  padded?: boolean;
  /** Widest the content may be. Dashboards pass a larger value. */
  maxWidth?: number;
}) {
  const insets = useSafeAreaInsets();
  const t = useT();
  const { wide } = useLayout();
  const goBack = typeof back === 'function' ? back : () => (router.canGoBack() ? router.back() : router.replace('/'));
  const header = (back || title || right) && (
    <View style={{ gap: 8, marginBottom: 6 }}>
      {back ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch' }}>
          <Pressable onPress={goBack} accessibilityRole="link" accessibilityLabel={t('common.back')}
            style={(s) => [{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 6, paddingStart: 6, paddingEnd: 14, borderRadius: 999, backgroundColor: (s as { hovered?: boolean }).hovered ? colors.white : 'rgba(255,255,255,0.7)', borderWidth: 1, borderColor: colors.border }, shadow(1), transition]}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="back" color={colors.primary} size={16} strokeWidth={2.6} />
            </View>
            <Text variant="smallStrong" color={colors.text}>{t('common.back')}</Text>
          </Pressable>
          {right}
        </View>
      ) : null}
      {title ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text variant={wide ? 'display' : 'h1'} accessibilityRole="header" style={{ flex: 1 }}>{title}</Text>
          {!back ? right : null}
        </View>
      ) : null}
      {subtitle ? <Text variant="body" color={colors.muted} style={{ fontSize: wide ? 18 : 16, lineHeight: wide ? 28 : 24 }}>{subtitle}</Text> : null}
    </View>
  );
  const pad: ViewStyle = padded ? { paddingHorizontal: wide ? 36 : 16, paddingTop: wide ? 32 : 18, paddingBottom: 40 + insets.bottom, gap: 18 } : {};
  const width: ViewStyle = { maxWidth, width: '100%', alignSelf: 'center' };
  return (
    <Enter from={back ? 'side' : 'below'} style={{ flex: 1, backgroundColor: colors.bgMid }}>
      <LinearGradient pointerEvents="none" colors={['rgba(16,185,129,0.12)', 'rgba(59,130,246,0.05)', 'rgba(244,247,250,0)']} locations={[0, 0.5, 1]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 380 }} />
      <View style={{ paddingTop: topInset ? insets.top : 0 }}>{stripe ? <Stripe height={4} /> : null}</View>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[pad, width, contentStyle]}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.primary} /> : undefined}
        >
          {header}
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, width, pad, contentStyle]}>
          {header}
          {children}
        </View>
      )}
    </Enter>
  );
}

export function Loading() {
  return (
    <View style={{ padding: 40, alignItems: 'center' }}>
      <ActivityIndicator color={colors.primary} size="large" />
    </View>
  );
}

export function ErrorView({ onRetry }: { onRetry?: () => void }) {
  const t = useT();
  return (
    <View style={[{ padding: 18, gap: 8, borderWidth: 1, borderColor: colors.emergencyBorder, backgroundColor: colors.white, borderRadius: 16 }, shadow(1)]}>
      <Text variant="bodyStrong">{t('common.error')}</Text>
      {onRetry ? (
        <Pressable onPress={onRetry} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text variant="body" color={colors.link} style={{ textDecorationLine: 'underline' }}>{t('common.retry')}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function SectionTitle({ children }: { children: string }) {
  return <Text variant="h2" style={{ marginTop: 14, marginBottom: -2 }} accessibilityRole="header">{children}</Text>;
}

/** Coloured information panel with an icon. */
export function Notice({ tone = 'info', title, children }: { tone?: 'info' | 'warn' | 'danger' | 'ok'; title?: string; children: ReactNode }) {
  const c = {
    info: { fg: '#1D4ED8', bg: '#EFF6FF', line: '#BFDBFE', icon: 'info' as const },
    warn: { fg: '#B45309', bg: '#FFFBEB', line: '#FDE68A', icon: 'alert' as const },
    danger: { fg: colors.emergency, bg: '#FEF2F2', line: '#FECACA', icon: 'alert' as const },
    ok: { fg: colors.primary, bg: '#ECFDF5', line: '#A7F3D0', icon: 'check' as const },
  }[tone];
  return (
    <View style={{ flexDirection: 'row', gap: 12, backgroundColor: c.bg, borderWidth: 1, borderColor: c.line, padding: 16, borderRadius: 16 }}>
      <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={c.icon} color={c.fg} size={16} strokeWidth={2.4} />
      </View>
      <View style={{ flex: 1, gap: 4, justifyContent: 'center' }}>
        {title ? <Text variant="bodyStrong">{title}</Text> : null}
        {typeof children === 'string' ? <Text color={colors.textSoft}>{children}</Text> : children}
      </View>
    </View>
  );
}

/**
 * Pages arrive like an app's: pages with a Back button slide in from the side (as on iPhone),
 * main pages rise in softly. Transform and opacity only, so it stays smooth on phones.
 */
function Enter({ from, style, children }: { from: 'side' | 'below'; style: ViewStyle; children: ReactNode }) {
  const { rtl } = useLang();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: from === 'side' ? 280 : 220, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start();
  }, [v, from]);
  const shift = from === 'side'
    ? { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [rtl ? -36 : 36, 0] }) }
    : { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) };
  return <Animated.View style={[style, { opacity: v.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1, 1] }), transform: [shift] }]}>{children}</Animated.View>;
}
