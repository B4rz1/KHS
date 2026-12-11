export interface ImagingOrder {
  id: string; reference: string; modality: 'XRAY' | 'CT' | 'MRI' | 'ULTRASOUND' | 'MAMMOGRAPHY' | 'FLUOROSCOPY'; modalityLabel: string; bodyPart: string; clinicalQuestion: string;
  priority: 'ROUTINE' | 'URGENT'; contrast: boolean; pregnancyStatus: string | null; status: 'ORDERED' | 'SCHEDULED' | 'PERFORMED' | 'REPORTED' | 'CANCELLED';
  createdAt: string; scheduledAt: string | null; performedAt: string | null; radiationDose: string | null; findings: string | null; impression: string | null; critical: boolean;
  reportedAt: string | null; reportedBy: string | null; orderedBy: string; from: string | null; patient: { id: string; fullName: string; khsId: string; dateOfBirth: string; sex: string };
}
export const MODALITIES = ['XRAY', 'CT', 'MRI', 'ULTRASOUND', 'MAMMOGRAPHY', 'FLUOROSCOPY'] as const;
