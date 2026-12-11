/**
 * Child immunisation schedule, following the Iraq national EPI schedule as published by WHO/UNICEF.
 * The Ministry of Health should confirm it before real use; change it here and every screen follows.
 */
export interface ScheduleDose { vaccine: string; dose: number; ageDays: number; label: string }

const M = 30.44;
export const VACCINE_NAME: Record<string, string> = {
  BCG: 'BCG (tuberculosis)',
  HEPB: 'Hepatitis B (birth dose)',
  OPV: 'Polio (oral, OPV)',
  HEXA: 'Hexavalent (diphtheria, tetanus, whooping cough, polio, Hib, hepatitis B)',
  ROTA: 'Rotavirus',
  PCV: 'Pneumococcal (PCV)',
  MEASLES: 'Measles',
  VITA: 'Vitamin A',
  MMR: 'MMR (measles, mumps, rubella)',
  DTP: 'DTP booster (diphtheria, tetanus, whooping cough)',
};

export const AGE_LABEL: Record<number, string> = { 0: 'At birth', 61: '2 months', 122: '4 months', 183: '6 months', 274: '9 months', 365: '12 months', 548: '18 months', 1461: '4 years' };

const at = (months: number) => Math.round(months * M);
const raw: [string, number, number][] = [
  ['BCG', 1, 0], ['HEPB', 1, 0], ['OPV', 1, 0],
  ['HEXA', 1, at(2)], ['OPV', 2, at(2)], ['ROTA', 1, at(2)], ['PCV', 1, at(2)],
  ['HEXA', 2, at(4)], ['OPV', 3, at(4)], ['ROTA', 2, at(4)], ['PCV', 2, at(4)],
  ['HEXA', 3, at(6)], ['OPV', 4, at(6)], ['PCV', 3, at(6)],
  ['MEASLES', 1, at(9)], ['VITA', 1, at(9)],
  ['MMR', 1, at(12)],
  ['MMR', 2, at(18)], ['DTP', 1, at(18)], ['OPV', 5, at(18)], ['VITA', 2, at(18)],
  ['DTP', 2, at(48)], ['OPV', 6, at(48)],
];
export const EPI: ScheduleDose[] = raw.map(([vaccine, dose, ageDays]) => ({ vaccine, dose, ageDays, label: VACCINE_NAME[vaccine] ?? vaccine }));

/** Ages the schedule applies to (under 7 years). */
export const SCHEDULE_MAX_AGE_DAYS = 7 * 365;
/** Days after the due date before a dose counts as overdue. */
export const GRACE_DAYS = 28;

export type DoseStatus = 'GIVEN' | 'DUE' | 'OVERDUE' | 'UPCOMING';

export function scheduleFor(dob: Date, given: { vaccine: string; dose: number; givenAt: Date; facility?: string | null; batchNo?: string | null }[], now = new Date()) {
  const ageDays = Math.floor((now.getTime() - dob.getTime()) / 86400_000);
  const key = (v: string, d: number) => `${v}:${d}`;
  const byKey = new Map(given.map((g) => [key(g.vaccine, g.dose), g]));
  const doses = EPI.map((d) => {
    const due = new Date(dob.getTime() + d.ageDays * 86400_000);
    const g = byKey.get(key(d.vaccine, d.dose));
    const status: DoseStatus = g ? 'GIVEN' : ageDays >= d.ageDays + GRACE_DAYS ? 'OVERDUE' : ageDays >= d.ageDays ? 'DUE' : 'UPCOMING';
    return { vaccine: d.vaccine, dose: d.dose, name: d.label, age: AGE_LABEL[d.ageDays] ?? `${Math.round(d.ageDays / M)} months`, ageDays: d.ageDays, dueDate: due.toISOString().slice(0, 10), status, givenAt: g?.givenAt ?? null, facility: g?.facility ?? null, batchNo: g?.batchNo ?? null };
  });
  const applies = ageDays < SCHEDULE_MAX_AGE_DAYS;
  const counts = { given: doses.filter((d) => d.status === 'GIVEN').length, due: doses.filter((d) => d.status === 'DUE').length, overdue: doses.filter((d) => d.status === 'OVERDUE').length, total: doses.length };
  const next = doses.find((d) => d.status !== 'GIVEN') ?? null;
  return { applies, ageDays, counts, next, doses };
}

/** Measurement codes, units and when a value needs attention. */
export const OBS: Record<string, { label: string; unit: string; min: number; max: number; high?: number; low?: number; borderline?: number; decimals: number }> = {
  BP_SYS: { label: 'Blood pressure (systolic)', unit: 'mmHg', min: 50, max: 260, high: 140, low: 90, borderline: 130, decimals: 0 },
  BP_DIA: { label: 'Blood pressure (diastolic)', unit: 'mmHg', min: 30, max: 160, high: 90, borderline: 85, decimals: 0 },
  PULSE: { label: 'Pulse', unit: 'bpm', min: 20, max: 250, high: 100, low: 50, decimals: 0 },
  WEIGHT: { label: 'Weight', unit: 'kg', min: 0.5, max: 350, decimals: 1 },
  HEIGHT: { label: 'Height', unit: 'cm', min: 30, max: 250, decimals: 0 },
  GLUCOSE: { label: 'Blood sugar (fasting)', unit: 'mg/dL', min: 20, max: 800, high: 126, low: 70, borderline: 100, decimals: 0 },
  HBA1C: { label: 'HbA1c', unit: '%', min: 3, max: 20, high: 6.5, borderline: 5.7, decimals: 1 },
  SPO2: { label: 'Oxygen level', unit: '%', min: 50, max: 100, low: 94, decimals: 0 },
  TEMP: { label: 'Temperature', unit: '°C', min: 30, max: 45, high: 38, low: 35, decimals: 1 },
  CHOLESTEROL: { label: 'Cholesterol (total)', unit: 'mg/dL', min: 50, max: 600, high: 240, borderline: 200, decimals: 0 },
};

export function flag(code: string, value: number): 'HIGH' | 'LOW' | 'BORDERLINE' | 'NORMAL' {
  const o = OBS[code];
  if (!o) return 'NORMAL';
  if (o.high !== undefined && value >= o.high) return 'HIGH';
  if (o.low !== undefined && value < o.low) return 'LOW';
  if (o.borderline !== undefined && value >= o.borderline) return 'BORDERLINE';
  return 'NORMAL';
}
