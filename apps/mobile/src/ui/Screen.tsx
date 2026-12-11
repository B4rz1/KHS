import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@/lib/i18n';
import { Icon } from './Icon';
import { Stripe } from './Stripe';
import { Text } from './Text';
import { colors } from './theme';

/** Page frame: soft green-to-blue background, flag stripe, optional back bar and title. */
export function Screen({
  children, title, subtitle, back, scroll = true, stripe = true, right, contentStyle, refreshing, onRefresh, padded = true,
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
}) {
  const insets = useSafeAreaInsets();
  const t = useT();
  const goBack = typeof back === 'function' ? back : () => (router.canGoBack() ? router.back() : router.replace('/'));
  const header = (back || title) && (
    <View style={{ gap: 4, marginBottom: 6 }}>
      {back ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable onPress={goBack} accessibilityRole="button" accessibilityLabel={t('common.back')} style={{ minHeight: 44, minWidth: 44, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Icon name="back" color={colors.primary} size={20} strokeWidth={2.2} />
            <Text variant="bodyStrong" color={colors.primary}>{t('common.back')}</Text>
          </Pressable>
          {right}
        </View>
      ) : null}
      {title ? <Text variant="h1" accessibilityRole="header">{title}</Text> : null}
      {subtitle ? <Text variant="body" color={colors.muted}>{subtitle}</Text> : null}
    </View>
  );
  const pad: ViewStyle = padded ? { padding: 20, paddingBottom: 28 + insets.bottom, gap: 16 } : {};
  return (
    <LinearGradient colors={[colors.bgFrom, colors.bgMid, colors.bgTo]} locations={[0, 0.38, 1]} style={{ flex: 1 }}>
      <View style={{ paddingTop: insets.top }}>{stripe ? <Stripe /> : null}</View>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[pad, { maxWidth: 640, width: '100%', alignSelf: 'center' }, contentStyle]}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.primary} /> : undefined}
        >
          {header}
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1, maxWidth: 640, width: '100%', alignSelf: 'center' }, pad, contentStyle]}>
          {header}
          {children}
        </View>
      )}
    </LinearGradient>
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
    <View style={{ padding: 24, alignItems: 'center', gap: 12 }}>
      <Icon name="alert" color={colors.emergency} size={28} />
      <Text align="center" color={colors.muted}>{t('common.error')}</Text>
      {onRetry ? (
        <Pressable onPress={onRetry} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text variant="bodyStrong" color={colors.primary}>{t('common.retry')}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function SectionTitle({ children }: { children: string }) {
  return <Text variant="h3" style={{ marginTop: 6, marginBottom: -4 }} accessibilityRole="header">{children}</Text>;
}
