import { api } from '@/lib/api';
import type { IconName } from '@/ui';

export const GOVERNORATES = ['Erbil', 'Sulaymaniyah', 'Duhok', 'Halabja', 'Garmiyan', 'Raparin'] as const;
export const KINDS = ['HOSPITAL', 'HEALTH_CENTRE', 'CLINIC', 'PHARMACY', 'LAB', 'IMAGING'] as const;
export type Kind = (typeof KINDS)[number];

export interface DirFacility {
  id: string; name: string; kind: Kind; typeLabel: string; sector: 'PUBLIC' | 'PRIVATE'; governorate: string; city: string;
  address: string | null; phone: string | null; bedCount: number | null; open24h: boolean; hours: string; services: string[];
}
export interface DirDetail extends DirFacility { licenceNumber: string | null; staff: number; bookable: boolean; nearby: DirFacility[] }
export interface DirStats {
  facilities: number; hospitals: number; publicHospitals: number; healthCentres: number; clinics: number; pharmacies: number; labs: number; imaging: number;
  beds: number; staff: number; medicines: number;
  governorates: { governorate: string; facilities: number; hospitals: number; pharmacies: number; beds: number }[];
}
export interface DirFilter { q?: string; kind?: string | null; governorate?: string | null; sector?: string | null; service?: string | null; open24h?: boolean }

const qs = (f: DirFilter & { page?: number }) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v !== undefined && v !== null && v !== '' && v !== false) p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : '';
};

export const statsQuery = { queryKey: ['directory', 'stats'], queryFn: () => api<DirStats>('/directory/stats', { auth: false }), staleTime: 300_000 };
export const listDirectory = (f: DirFilter, page: number) => api<{ total: number; page: number; pageSize: number; items: DirFacility[] }>(`/directory${qs({ ...f, page })}`, { auth: false });
export const facilityQuery = (id: string) => ({ queryKey: ['directory', 'facility', id], queryFn: () => api<DirDetail>(`/directory/${id}`, { auth: false }) });

export const KIND_ICON: Record<Kind, IconName> = { HOSPITAL: 'building', HEALTH_CENTRE: 'stethoscope', CLINIC: 'user', PHARMACY: 'pill', LAB: 'flask', IMAGING: 'xray' };
export const KIND_HUE = { HOSPITAL: 'emerald', HEALTH_CENTRE: 'teal', CLINIC: 'blue', PHARMACY: 'violet', LAB: 'amber', IMAGING: 'indigo' } as const;

/** Icon per service code. */
export const SERVICE_ICON: Record<string, IconName> = {
  EMERGENCY: 'ambulance', INPATIENT: 'bed', OUTPATIENT: 'stethoscope', SURGERY: 'medkit', ICU: 'activity', MATERNITY: 'family', ANTENATAL: 'heart',
  NEONATAL: 'family', CHILDREN: 'family', CARDIOLOGY: 'heart', ONCOLOGY: 'shield', DIALYSIS: 'drop', BURNS: 'medkit', ORTHOPAEDICS: 'ruler',
  EYE: 'scan', DENTAL: 'sparkle', MENTAL_HEALTH: 'message', VACCINATION: 'syringe', CHRONIC: 'chart', FAMILY_PLANNING: 'users', LAB: 'flask',
  BLOOD_BANK: 'drop', XRAY: 'xray', CT: 'layers', MRI: 'layers', ULTRASOUND: 'scan', PHARMACY: 'pill', PRESCRIPTIONS: 'pill', VIDEO: 'video', GP: 'stethoscope',
};
/** Services offered as quick filters in Find care. */
export const SERVICE_FILTERS = ['EMERGENCY', 'MATERNITY', 'CHILDREN', 'VACCINATION', 'DIALYSIS', 'ONCOLOGY', 'CARDIOLOGY', 'MENTAL_HEALTH', 'CT', 'MRI', 'DENTAL', 'EYE'] as const;
