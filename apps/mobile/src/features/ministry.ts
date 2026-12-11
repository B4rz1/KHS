import { api } from '@/lib/api';

export const GOVERNORATES = ['Erbil', 'Sulaymaniyah', 'Duhok', 'Halabja', 'Garmiyan', 'Raparin'] as const;
export interface Overview {
  governorate: string | null;
  facilities: { total: number; publicHospitals: number; privateHospitals: number; healthCentres: number; clinics: number; pharmacies: number; publicPharmacies: number; labs: number; imaging: number };
  beds: { total: number; occupied: number; free: number; occupancy: number; licensed: number };
  emergency: { waiting: number; inTreatment: number };
  admitted: number;
  waiting: { referrals: number; lab: number; imaging: number };
  prescriptions: { issued30: number; collected30: number };
  patients: number;
  diseases: { disease: string; count: number }[];
  medicines: { registered: number; suspended: number; recalled: number; recalledBatches: number };
  stock: { low: number; expiring: number };
  byGovernorate: { governorate: string; hospitals: number; facilities: number; beds: number; licensedBeds: number; pharmacies: number; admitted: number; edWaiting: number; notifications: number }[];
}
export const overviewQuery = (g: string | null) => ({ queryKey: ['ministry', 'overview', g], queryFn: () => api<Overview>(`/ministry/overview${g ? `?governorate=${g}` : ''}`), refetchInterval: 60_000 });
