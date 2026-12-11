import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useT } from '@/lib/i18n';
import { Card, colors, FadeUp, Flag, Screen, Text } from '@/ui';

/** Shared frame for the sign-in screens. Slides in on entry. */
export function AuthFrame({ title, subtitle, children, clinician }: { title: string; subtitle: string; children: ReactNode; clinician?: boolean }) {
  const t = useT();
  return (
    <Screen>
      <FadeUp style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }}>
        <Flag width={40} label={t('brand.flagLabel')} />
        <View>
          <Text variant="h3" style={{ letterSpacing: 1.5 }}>KHS</Text>
          <Text variant="caption" color={colors.muted}>{clinician ? t('clinician.appName') : t('brand.system')}</Text>
        </View>
      </FadeUp>
      <FadeUp index={1} style={{ gap: 6, marginTop: 18 }}>
        <Text variant="h1" accessibilityRole="header">{title}</Text>
        <Text color={colors.muted}>{subtitle}</Text>
      </FadeUp>
      <FadeUp index={2}>
        <Card style={{ gap: 14 }}>{children}</Card>
      </FadeUp>
    </Screen>
  );
}
