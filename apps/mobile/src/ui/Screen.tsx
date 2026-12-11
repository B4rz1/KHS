import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@/lib/i18n';
import { Icon } from './Icon';
import { Stripe } from './Stripe';
import { Text } from './Text';
import { colors, useLayout } from './theme';

/**
 * Page frame: plain grey-white background, optional "Back" link, page title and summary.
 * Content is limited to a readable width on tablets and computers.
 */
export function Screen({
  children, title, subtitle, back, scroll = true, stripe = false, right, contentStyle, refreshing, onRefresh, padded = true, maxWidth = 760,
}: {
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
    <View style={{ gap: 6, marginBottom: 4 }}>
      {back ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable onPress={goBack} accessibilityRole="link" accessibilityLabel={t('common.back')} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <Icon name="back" color={colors.link} size={18} strokeWidth={2.4} />
            <Text variant="body" color={colors.link} style={{ textDecorationLine: 'underline' }}>{t('common.back')}</Text>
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
  const pad: ViewStyle = padded ? { paddingHorizontal: wide ? 32 : 16, paddingTop: wide ? 32 : 20, paddingBottom: 32 + insets.bottom, gap: 16 } : {};
  const width: ViewStyle = { maxWidth, width: '100%', alignSelf: 'center' };
  return (
    <View style={{ flex: 1, backgroundColor: colors.bgMid }}>
      <View style={{ paddingTop: insets.top }}>{stripe ? <Stripe height={4} /> : null}</View>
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
    </View>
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
    <View style={{ padding: 16, gap: 8, borderStartWidth: 4, borderStartColor: colors.emergency, backgroundColor: colors.white, borderRadius: 10 }}>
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
  return <Text variant="h2" style={{ marginTop: 12, marginBottom: -4 }} accessibilityRole="header">{children}</Text>;
}

/** Coloured information panel (NHS "inset text" / "warning callout" style). */
export function Notice({ tone = 'info', title, children }: { tone?: 'info' | 'warn' | 'danger' | 'ok'; title?: string; children: ReactNode }) {
  const c = { info: [colors.link, colors.infoBg], warn: ['#FFB81C', colors.warnBg], danger: [colors.emergency, colors.badBg], ok: [colors.primary, colors.okBg] }[tone];
  return (
    <View style={{ borderStartWidth: 4, borderStartColor: c[0], backgroundColor: c[1], padding: 16, gap: 4, borderRadius: 10 }}>
      {title ? <Text variant="bodyStrong">{title}</Text> : null}
      {typeof children === 'string' ? <Text>{children}</Text> : children}
    </View>
  );
}
