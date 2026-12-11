/** Shared API types. Keep in step with apps/api/prisma/schema.prisma. */

export type AccountType = 'patient' | 'clinician';
export type Sector = 'PUBLIC' | 'PRIVATE';
export type FacilityKind = 'HOSPITAL' | 'CLINIC' | 'HEALTH_CENTRE' | 'PHARMACY' | 'LAB' | 'IMAGING';
export type AppointmentStatus = 'PENDING_PAYMENT' | 'BOOKED' | 'CANCELLED' | 'ATTENDED' | 'NO_SHOW';
export type PaymentMethod = 'CARD' | 'AT_RECEPTION';
export type PrescriptionRequestStatus = 'WAITING' | 'APPROVED' | 'DECLINED' | 'READY' | 'COLLECTED';
export type SubscriptionPlan = 'MONTHLY' | 'YEARLY';
export type SubscriptionStatus = 'ACTIVE' | 'GRACE' | 'LAPSED' | 'EXEMPT';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  accountType: AccountType;
}

export interface PatientSummary {
  id: string;
  khsId: string;
  fullName: string;
  initials: string;
  dateOfBirth: string;
  sex: string;
  bloodType: string | null;
  mainAllergy: string | null;
  occupation: string | null;
  preferredLanguage: string;
}

export interface FacilityDto {
  id: string;
  name: string;
  kind: FacilityKind;
  typeLabel: string;
  sector: Sector;
  city: string;
}

export interface SlotDto {
  id: string;
  start: string;
  end: string;
  feeIQD: number | null;
}

export interface AppointmentDto {
  id: string;
  status: AppointmentStatus;
  start: string;
  service: string;
  clinicianName: string | null;
  facility: FacilityDto;
  paymentMethod: PaymentMethod | null;
  feeIQD: number | null;
}

export interface RecordItem {
  id: string;
  title: string;
  meta: string;
  body?: string;
  chip?: string;
  tone?: 'ok' | 'warn' | 'bad' | 'neutral';
  heading?: boolean;
}

export interface RecordSection {
  id: string;
  label: string;
  hint: string;
  items: RecordItem[];
}
