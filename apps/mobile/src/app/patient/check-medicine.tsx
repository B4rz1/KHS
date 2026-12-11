import { useT } from '@/lib/i18n';
import { Screen } from '@/ui';
import { MedicineCheck } from '@/features/MedicineCheck';

export default function PatientCheckMedicine() {
  const t = useT();
  return <Screen back title={t('medcheck.title')} maxWidth={760}><MedicineCheck /></Screen>;
}
