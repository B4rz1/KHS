import { initials } from '@khs/i18n';

export function displayPhone(p: string | null): string | null {
  if (!p) return null;
  const m = p.match(/^\+964(\d{3})(\d{3})(\d{4})$/);
  return m ? `+964 ${m[1]} ${m[2]} ${m[3]}` : p;
}

export function displayNationalId(n: string | null): string | null {
  if (!n) return null;
  return n.length === 14 ? `${n.slice(0, 4)} ${n.slice(4, 8)} ${n.slice(8, 12)} ${n.slice(12)}` : n;
}

export function ageOn(dob: Date, now = new Date()): number {
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const m = now.getUTCMonth() - dob.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < dob.getUTCDate())) age--;
  return age;
}

export { initials };

export const SERVICE_LABEL: Record<string, string> = {
  GENERAL: 'General doctor',
  SPECIALIST: 'Specialist',
  LAB_TEST: 'Lab test',
  IMAGING: 'Imaging',
  VIDEO: 'Video consultation',
};
