import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useSession } from '@/lib/session';
import { colors } from '@/ui';

export type Flag = 'HIGH' | 'LOW' | 'BORDERLINE' | 'NORMAL';
export interface Dose { vaccine: string; dose: number; name: string; age: string; ageDays: number; dueDate: string; status: 'GIVEN' | 'DUE' | 'OVERDUE' | 'UPCOMING'; givenAt: string | null; facility: string | null; batchNo: string | null }
export interface HealthSummary {
  latest: Record<string, { value: number; unit: string; takenAt: string; flag: Flag; place: string | null }>;
  series: Record<string, { value: number; takenAt: string }[]>;
  bmi: number | null;
  bmiFlag: Flag | null;
  vaccinations: { applies: boolean; ageDays: number; counts: { given: number; due: number; overdue: number; total: number }; next: Dose | null; doses: Dose[]; other: { vaccine: string; name: string; dose: number; givenAt: string; facility: string | null }[] };
  ranges: Record<string, { label: string; unit: string; min: number; max: number; high?: number; low?: number; borderline?: number; decimals: number }>;
}

export function useMyHealth() {
  const { actingFor } = useSession();
  return useQuery({ queryKey: ['health', actingFor ?? 'self'], queryFn: () => api<HealthSummary>('/me/health') });
}

export interface Care {
  referrals: { id: string; reference: string; specialty: string; to: string; toCity: string | null; by: string; urgency: string; status: string; response: string | null; createdAt: string; decidedAt: string | null; waitingDays: number }[];
  tests: { id: string; reference: string; tests: string[]; lab: string; by: string; priority: string; status: string; createdAt: string; resultedAt: string | null }[];
  scans: { id: string; reference: string; modality: string; bodyPart: string; centre: string; by: string; priority: string; status: string; scheduledAt: string | null; createdAt: string; reportedAt: string | null }[];
  prescriptions: { id: string; status: string; pharmacy: string | null; medicines: string[]; createdAt: string }[];
  stays: { id: string; reference: string; hospital: string; ward: string; bed: string | null; reason: string; status: string; admittedAt: string; dischargedAt: string | null }[];
  emergency: { id: string; hospital: string; arrivedAt: string; status: string; triage: number | null }[];
}

export function useMyCare() {
  const { actingFor } = useSession();
  return useQuery({ queryKey: ['care', actingFor ?? 'self'], queryFn: () => api<Care>('/me/care') });
}

export const FLAG_TONE: Record<Flag, { fg: string; bg: string; key: string }> = {
  HIGH: { fg: colors.badFg, bg: colors.badBg, key: 'health.flagHIGH' },
  LOW: { fg: colors.badFg, bg: colors.badBg, key: 'health.flagLOW' },
  BORDERLINE: { fg: colors.warnFg, bg: colors.warnBg, key: 'health.flagBORDERLINE' },
  NORMAL: { fg: colors.okFg, bg: colors.okBg, key: 'health.flagNORMAL' },
};

export const DOSE_TONE = {
  GIVEN: { fg: colors.okFg, bg: colors.okBg, dot: colors.primary },
  DUE: { fg: colors.warnFg, bg: colors.warnBg, dot: '#ED8B00' },
  OVERDUE: { fg: colors.badFg, bg: colors.badBg, dot: colors.emergency },
  UPCOMING: { fg: colors.neutralFg, bg: colors.neutralBg, dot: colors.borderStrong },
} as const;

/** Round a measurement for display. */
export const fmt = (v: number, decimals = 0) => (decimals ? v.toFixed(decimals) : String(Math.round(v)));
