import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import { useSession } from './session';

/** Query keys include who we are acting for, so switching to a child never shows the parent's data. */
function useKey(...parts: unknown[]) {
  const { actingFor } = useSession();
  return [...parts, actingFor ?? 'self'];
}

export interface Profile {
  id: string;
  khsId: string;
  fullName: string;
  names: Record<string, string | null>;
  initials: string;
  dateOfBirth: string;
  age: number;
  sex: string;
  nationalId: string | null;
  phone: string | null;
  bloodType: string | null;
  address: string | null;
  city: string | null;
  occupation: string | null;
  peshmergaGreetingOn: boolean;
  emergencyContact: string | null;
  preferredLanguage: string;
  mainAllergy: string | null;
  allergies: string[];
  conditions: string[];
  relationship?: string;
}

export interface Facility {
  id: string;
  name: string;
  kind: string;
  typeLabel: string;
  sector: 'PUBLIC' | 'PRIVATE';
  city: string;
  address: string | null;
}

export interface Appointment {
  id: string;
  status: string;
  start: string;
  end: string;
  service: string;
  serviceCode: string;
  mode: string;
  reason: string | null;
  clinician: string | null;
  facility: Facility;
  paymentMethod: 'CARD' | 'AT_RECEPTION' | null;
  paid: boolean;
  feeIQD: number | null;
}

export interface RecordSection {
  id: string;
  section: string;
  label: string;
  hint: string;
  count: number;
  items: { heading?: string; id?: string; title?: string; meta?: string | null; body?: string | null; chip?: string | null; tone?: string; action?: string | null }[];
}

export const useProfile = () => {
  const key = useKey('me');
  return useQuery({ queryKey: key, queryFn: () => api<Profile>('/me') });
};
export const useFamily = () => useQuery({ queryKey: ['family'], queryFn: () => api<{ me: Profile; children: Profile[] }>('/me/family') });
export const useAppointments = () => {
  const key = useKey('appointments');
  return useQuery({ queryKey: key, queryFn: () => api<{ upcoming: Appointment[]; past: Appointment[]; next: Appointment | null }>('/appointments') });
};
export const useRecord = () => {
  const key = useKey('record');
  return useQuery({ queryKey: key, queryFn: () => api<RecordSection[]>('/record') });
};
export const useEmergencyCard = () => {
  const key = useKey('emergency');
  return useQuery({
    queryKey: key,
    queryFn: () =>
      api<{ fullName: string; khsId: string; dateOfBirth: string; nationalId: string | null; bloodType: string | null; allergies: { title: string; severity: string | null }[]; conditions: string[]; medicines: string[]; emergencyContact: string | null; qrPayload: string }>('/me/emergency-card'),
  });
};
export const usePrescriptions = () => {
  const key = useKey('prescriptions');
  return useQuery({
    queryKey: key,
    queryFn: () =>
      api<{ pharmacy: Facility | null; medicines: { id: string; name: string; dose: string; quantity: string; lastIssuedAt: string | null }[]; requests: { id: string; status: string; createdAt: string; decidedAt: string | null; medicines: string[]; pharmacy: string | null }[] }>('/prescriptions'),
  });
};
export interface ConversationSummary {
  id: string;
  name: string;
  role: string;
  initials: string;
  canReply: boolean;
  unread: number;
  last: { body: string; sentAt: string } | null;
}
export const useConversations = () => {
  const key = useKey('conversations');
  return useQuery({ queryKey: key, queryFn: () => api<ConversationSummary[]>('/conversations'), refetchInterval: 30_000 });
};
export const useSubscription = () =>
  useQuery({
    queryKey: ['subscription'],
    queryFn: () =>
      api<{
        subscription: { plan: 'MONTHLY' | 'YEARLY'; status: string; renewsOn: string } | null;
        history: { id: string; amountIQD: number; status: string; paidAt: string | null; cardBrand: string | null; cardLast4: string | null }[];
        cards: { id: string; brand: string; last4: string; expMonth: number; expYear: number }[];
        plans: { plan: 'MONTHLY' | 'YEARLY'; priceIQD: number; saveIQD?: number }[];
      }>('/subscription'),
  });

export function useInvalidate() {
  const qc = useQueryClient();
  return (...keys: string[]) => Promise.all(keys.map((k) => qc.invalidateQueries({ queryKey: [k] })));
}

export { useMutation };
