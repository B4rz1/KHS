import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLang, useT } from '@/lib/i18n';
import { useProfile, useRecord } from '@/lib/queries';
import { personName } from '@/features/names';
import { DicomViewer, ReportText } from '@/features/dicom/DicomViewer';
import { demoKindFor, demoStudy } from '@/features/dicom/phantoms';

/**
 * The patient's scan in the KHS image viewer. Until the KHS PACS (DICOMweb) is connected, the pictures
 * are KHS demo images drawn on the device and clearly labelled as such. Never fetch scan pictures from the web.
 */
export default function Pacs() {
  const t = useT();
  const { tc } = useLang();
  const insets = useSafeAreaInsets();
  const { entry } = useLocalSearchParams<{ entry?: string }>();
  const rec = useRecord();
  const me = useProfile();
  const item = rec.data?.find((s) => s.id === 'img')?.items.find((i) => i.id === entry);
  const p = me.data;
  const study = useMemo(() => {
    const words = `${item?.title ?? ''} ${item?.meta ?? ''}`;
    const modality = /ct\b|ct /i.test(words) ? 'CT' : /mri|mr\b/i.test(words) ? 'MRI' : /ultra/i.test(words) ? 'ULTRASOUND' : /x-?ray/i.test(words) ? 'XRAY' : undefined;
    return demoStudy(demoKindFor(modality, words), {
      name: p ? personName(p, 'en', (s) => s) : '',
      id: p?.khsId ?? '',
      dob: p?.dateOfBirth?.slice(0, 10),
      sex: p?.sex ? p.sex.charAt(0) : undefined,
    });
  }, [item?.title, item?.meta, p]);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/patient/record'));
  return (
    <View style={{ flex: 1, backgroundColor: '#000', paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <DicomViewer
        study={study}
        title={item?.title ? tc(item.title) : t('viewer.title')}
        onClose={back}
        report={item?.body ? (
          <ReportText>{tc(item.body)}{item.meta ? `\n\n${tc(item.meta)}` : ''}</ReportText>
        ) : undefined}
      />
    </View>
  );
}
