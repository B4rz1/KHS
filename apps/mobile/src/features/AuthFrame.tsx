import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useT } from '@/lib/i18n';
import { Card, colors, Flag, Notice, Screen, Text, useLayout } from '@/ui';
import { BrandBar } from './Shell';

/** Sign-in and registration frame: brand panel beside the form on iPad and PC, brand bar on phones. */
export function AuthFrame({ title, subtitle, children, clinician }: { title: string; subtitle: string; children: ReactNode; clinician?: boolean }) {
  const t = useT();
  const { wide } = useLayout();
  const form = (
    <Screen maxWidth={560}>
      <View style={{ gap: 6 }}>
        <Text variant={wide ? 'display' : 'h1'} accessibilityRole="header">{title}</Text>
        <Text color={colors.muted} style={{ fontSize: 18, lineHeight: 28 }}>{subtitle}</Text>
      </View>
      <Card style={{ gap: 18 }}>{children}</Card>
      <Notice tone="warn">{t('common.demo')}</Notice>
    </Screen>
  );
  if (!wide) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bgMid }}>
        <BrandBar subtitle={clinician ? t('clinician.appName') : undefined} />
        {form}
      </View>
    );
  }
  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <View style={{ width: '38%', maxWidth: 520, backgroundColor: colors.headerFrom, padding: 48, justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Flag width={56} label={t('brand.flagLabel')} />
          <View>
            <Text variant="h1" color={colors.white} style={{ letterSpacing: 2 }}>{t('brand.khs')}</Text>
            <Text color="rgba(255,255,255,.9)">{t('brand.system')}</Text>
          </View>
        </View>
        <View style={{ gap: 12 }}>
          <Text variant="display" color={colors.white}>{clinician ? t('clinician.appName') : t('brand.slogan')}</Text>
          <Text color="rgba(255,255,255,.88)" style={{ fontSize: 18, lineHeight: 28 }}>{t(clinician ? 'auth.panelClinician' : 'auth.panelPatient')}</Text>
        </View>
        <View style={{ height: 6, flexDirection: 'row' }} accessibilityElementsHidden>
          <View style={{ flex: 1, backgroundColor: colors.flagRed }} />
          <View style={{ flex: 1, backgroundColor: colors.flagWhite }} />
          <View style={{ flex: 1, backgroundColor: colors.flagGreen }} />
        </View>
      </View>
      <View style={{ flex: 1, backgroundColor: colors.bgMid, justifyContent: 'center' }}>{form}</View>
    </View>
  );
}
