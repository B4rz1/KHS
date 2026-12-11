import { api } from '@/lib/api';

/** Shared clinician queries and types. */
export interface ClinicianMe { id: string; fullName: string; role: string; specialty: string | null; licenceNumber: string; facility: { id: string; name: string; city: string } | null }
export interface ScheduleItem { appointmentId: string; start: string; mode: string; reason: string | null; patient: { id: string; fullName: string; khsId: string; dateOfBirth: string } }
export interface InboxItem { id: string; facility: string | null; patient: { id: string; fullName: string; khsId: string }; unread: number; last: { body: string; sentAt: string; fromPatient: boolean } | null }
export interface RxRequest { id: string; status: string; createdAt: string; note: string | null; decidedAt: string | null; patient: { id: string; fullName: string; khsId: string }; medicines: string[] }

export const clinicianMe = { queryKey: ['clinician', 'me'], queryFn: () => api<ClinicianMe>('/clinician/me') };
export const clinicianSchedule = { queryKey: ['clinician', 'schedule'], queryFn: () => api<{ date: string; isToday: boolean; items: ScheduleItem[] }>('/clinician/schedule') };
export const clinicianInbox = { queryKey: ['clinician', 'inbox'], queryFn: () => api<InboxItem[]>('/clinician/conversations'), refetchInterval: 30_000 };
export const clinicianRx = { queryKey: ['clinician', 'rx'], queryFn: () => api<RxRequest[]>('/clinician/rx-requests') };

/** "1994-03-12" → a UTC-midnight ISO string, so date helpers show the same calendar day. */
export const dobIso = (dob: string) => `${dob}T00:00:00.000Z`;

export interface StaffMe { id: string; fullName: string; role: 'DOCTOR' | 'NURSE' | 'PHARMACIST' | 'LAB' | 'RADIOLOGY' | 'RECEPTIONIST' | 'FACILITY_ADMIN' | 'MINISTRY'; specialty: string | null; licenceNumber: string; facility: { id: string; name: string; city: string; kind: string } | null }
export const staffMe = { queryKey: ['staff', 'me'], queryFn: () => api<StaffMe>('/staff/me'), staleTime: 5 * 60_000 };

/** Which app a staff role opens. */
export function homeFor(role: StaffMe['role']): '/pharmacy' | '/lab' | '/clinician' | '/radiology' | '/ministry' {
  return role === 'PHARMACIST' ? '/pharmacy' : role === 'LAB' ? '/lab' : role === 'RADIOLOGY' ? '/radiology' : role === 'MINISTRY' ? '/ministry' : '/clinician';
}
