/**
 * KHS image viewer, phone app version. The full viewer runs in the web app (DicomViewer.web.tsx);
 * in the native app this shows a short note until a native viewer is added.
 */
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useT } from '@/lib/i18n';
import { colors, Text } from '@/ui';
import type { Study } from './types';

export interface ViewerProps {
  study: Study;
  title?: string;
  onClose?: () => void;
  /** Report panel content, opened from the toolbar. */
  report?: ReactNode;
}

export function DicomViewer({ title }: ViewerProps) {
  const t = useT();
  return (
    <View style={{ flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 }}>
      <Text variant="h3" color={colors.white} align="center">{title ?? t('viewer.title')}</Text>
      <Text color="#93A69C" align="center">{t('viewer.webOnly')}</Text>
    </View>
  );
}

export function ReportText({ children }: { children: ReactNode }) {
  return <Text color={colors.white}>{children}</Text>;
}
