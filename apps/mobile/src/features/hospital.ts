import { api } from '@/lib/api';
import { colors } from '@/ui';

export interface Brief { id: string; fullName: string; khsId: string; dateOfBirth: string; sex: string; bloodType?: string | null }
export interface EdVisit {
  id: string; reference: string; arrivedAt: string; arrivalMode: 'AMBULANCE' | 'WALK_IN'; complaint: string; triage: number | null; status: 'WAITING' | 'IN_TREATMENT' | 'ADMITTED' | 'DISCHARGED' | 'LEFT';
  observations: { pulse?: number; systolic?: number; diastolic?: number; temperature?: number; spo2?: number; respRate?: number; pain?: number } | null;
  waitedMinutes: number; overTarget: boolean; seenBy: string | null; outcomeNote: string | null; outcomeAt: string | null; admittedTo: string | null; patient: Brief;
}
export interface HospitalSummary { hospital: { id: string; name: string; city: string; kind: string }; beds: number; occupied: number; free: number; waiting: number; notTriaged: number; treating: number; longestWait: number; overTarget: number; admittedToday: number; dischargedToday: number }
export interface AdmissionV { id: string; reference: string; reason: string; source: string; admittedAt: string; days: number; attending: string | null; patient: Brief }
export interface WardV { id: string; name: string; specialty: string; beds: { id: string; label: string; admission: AdmissionV | null }[]; waitingForBed: AdmissionV[] }

export const hospitalSummary = { queryKey: ['hospital', 'summary'], queryFn: () => api<HospitalSummary>('/hospital/summary'), refetchInterval: 30_000 };
export const wardsQuery = { queryKey: ['hospital', 'wards'], queryFn: () => api<WardV[]>('/hospital/wards') };

/** Manchester-style triage: colour, label key and maximum wait in minutes. */
export const TRIAGE: Record<number, { bg: string; fg: string; key: string; target: number }> = {
  1: { bg: '#D5281B', fg: '#FFFFFF', key: 'hospital.triage1', target: 0 },
  2: { bg: '#ED8B00', fg: '#FFFFFF', key: 'hospital.triage2', target: 10 },
  3: { bg: '#FFB81C', fg: '#212B32', key: 'hospital.triage3', target: 60 },
  4: { bg: '#007F3B', fg: '#FFFFFF', key: 'hospital.triage4', target: 120 },
  5: { bg: '#005EB8', fg: '#FFFFFF', key: 'hospital.triage5', target: 240 },
};
export const NOT_TRIAGED = { bg: colors.neutralBg, fg: colors.text };

export function ageOf(dob: string): number {
  const b = new Date(dob);
  const n = new Date();
  return n.getFullYear() - b.getFullYear() - (n < new Date(n.getFullYear(), b.getMonth(), b.getDate()) ? 1 : 0);
}
