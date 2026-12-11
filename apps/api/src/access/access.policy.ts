import type { ClinicianRole } from '../generated/prisma/client';

/**
 * The national access policy, in one place. The server enforces every number here;
 * the app shows the same rules to patients, staff and the Ministry.
 */
export const ACCESS_POLICY = {
  /** Emergency ("break-glass") access lasts this long and is always audited and shown to the patient. */
  BREAK_GLASS_HOURS: 24,
  /** A visit, message, emergency attendance, admission or accepted referral keeps a care relationship this long. */
  RELATIONSHIP_DAYS: 365,
  /** Staff are signed out after this many idle minutes in the app. */
  STAFF_IDLE_MINUTES: 15,
  /** Patients see who opened their record for this many days. */
  ACCESS_LOG_DAYS: 365,
} as const;

export type Capability = 'READ_RECORD' | 'WRITE_RECORD' | 'PRESCRIBE' | 'ORDER_TESTS' | 'REFER' | 'BREAK_GLASS' | 'DISPENSE' | 'RESULT_LABS' | 'REPORT_IMAGING' | 'HOSPITAL_FLOW' | 'NATIONAL_REGISTERS' | 'POPULATION_DATA';

/** What each staff role may do. Mirrors the role guards on the API routes. */
export const ROLE_CAPABILITIES: Record<ClinicianRole, Capability[]> = {
  DOCTOR: ['READ_RECORD', 'WRITE_RECORD', 'PRESCRIBE', 'ORDER_TESTS', 'REFER', 'BREAK_GLASS', 'HOSPITAL_FLOW'],
  NURSE: ['READ_RECORD', 'WRITE_RECORD', 'BREAK_GLASS', 'HOSPITAL_FLOW'],
  PHARMACIST: ['DISPENSE'],
  LAB: ['RESULT_LABS'],
  RADIOLOGY: ['REPORT_IMAGING'],
  RECEPTIONIST: [],
  FACILITY_ADMIN: [],
  MINISTRY: ['NATIONAL_REGISTERS', 'POPULATION_DATA'],
};

export const ALL_CAPABILITIES: Capability[] = ['READ_RECORD', 'WRITE_RECORD', 'PRESCRIBE', 'ORDER_TESTS', 'REFER', 'BREAK_GLASS', 'HOSPITAL_FLOW', 'DISPENSE', 'RESULT_LABS', 'REPORT_IMAGING', 'NATIONAL_REGISTERS', 'POPULATION_DATA'];

/** "KH-100871" -> "KH-1•••71": enough for an auditor to follow up, not enough to identify. */
export function maskKhsId(id: string): string {
  if (id.length <= 6) return '•••';
  return `${id.slice(0, 4)}•••${id.slice(-2)}`;
}
