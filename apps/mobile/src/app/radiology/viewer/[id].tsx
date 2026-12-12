import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@/lib/api';
import { useLang, useT } from '@/lib/i18n';
import { ErrorView, Loading } from '@/ui';
import { DicomViewer, ReportText } from '@/features/dicom/DicomViewer';
import { demoKindFor, demoStudy } from '@/features/dicom/phantoms';
import type { ImagingOrder } from '@/features/radiology';

/** The images of one imaging request, in the KHS image viewer (demo images until the PACS is connected). */
export default function RadiologyViewer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const { tc } = useLang();
  const insets = useSafeAreaInsets();
  const q = useQuery({ queryKey: ['radiology', 'order', id], queryFn: () => api<ImagingOrder>(`/radiology/orders/${id}`) });
  const o = q.data;
  const study = useMemo(() => (o ? demoStudy(demoKindFor(o.modality, o.bodyPart), {
    name: o.patient.fullName, id: o.patient.khsId, dob: o.patient.dateOfBirth?.slice(0, 10), sex: o.patient.sex?.charAt(0),
  }, new Date(o.performedAt ?? o.createdAt)) : null), [o]);
  const back = () => (router.canGoBack() ? router.back() : router.replace(`/radiology/order/${id}`));
  if (q.isLoading) return <Loading />;
  if (q.isError || !o || !study) return <ErrorView onRetry={() => void q.refetch()} />;
  return (
    <View style={{ flex: 1, backgroundColor: '#000', paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <DicomViewer
        study={study}
        title={`${t(`radiology.mod${o.modality}`)}: ${tc(o.bodyPart)}`}
        onClose={back}
        report={(
          <ReportText>
            {`${t('radiology.question')}\n${tc(o.clinicalQuestion)}`}
            {o.findings ? `\n\n${t('radiology.findings')}\n${tc(o.findings)}` : ''}
            {o.impression ? `\n\n${t('radiology.impression')}\n${tc(o.impression)}` : ''}
          </ReportText>
        )}
      />
    </View>
  );
}
