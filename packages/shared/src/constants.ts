/** Product-wide constants. Values marked GUESS in docs/KHS-handoff.md are easy to change here. */
export const EMERGENCY_NUMBER = '122';
export const PHONE_PREFIX = '+964';

export const SUBSCRIPTION = {
  monthlyIQD: 500,
  yearlyIQD: 5000,
  graceDays: 7,
  reminderDaysBefore: 3,
} as const;

export const OCCUPATIONS = [
  'Doctor', 'Nurse', 'Teacher', 'Engineer', 'Student', 'Peshmerga', 'Police',
  'Farmer', 'Business owner', 'Government employee', 'Retired', 'Other',
] as const;
export type Occupation = (typeof OCCUPATIONS)[number];

export const BLOOD_GROUPS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'] as const;

/** GUESS: working week Sunday to Thursday. */
export const WORKING_DAYS = [0, 1, 2, 3, 4] as const;

/** Children are managed by a parent until this age. */
export const ADULT_AGE = 18;

export const KHS_ID_PREFIX = 'KH-';
