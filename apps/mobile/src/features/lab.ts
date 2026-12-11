export interface LabResult { test: string; value: string; unit?: string; range?: string; flag: 'NORMAL' | 'LOW' | 'HIGH' | 'ABNORMAL' }
export interface LabOrder {
  id: string; reference: string; status: 'ORDERED' | 'SAMPLE_TAKEN' | 'RESULTED' | 'CANCELLED'; priority: 'ROUTINE' | 'URGENT'; tests: string[]; clinicalNotes: string | null;
  createdAt: string; sampleTakenAt: string | null; resultedAt: string | null; results: LabResult[] | null; resultComment: string | null; orderedBy: string; from: string | null;
  patient: { id: string; fullName: string; khsId: string; dateOfBirth: string; sex: string | null };
}
