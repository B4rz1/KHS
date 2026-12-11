import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { RecordSection } from '../generated/prisma/client';

/** Section order, labels and hints as in the designs. Labels are English source text; the apps translate them. */
export const SECTIONS: { id: RecordSection; key: string; label: string; hint: string }[] = [
  { id: 'VISITS', key: 'visits', label: 'Visits', hint: 'Every appointment and hospital stay' },
  { id: 'PAST_MEDICAL', key: 'pmh', label: 'Past medical history', hint: 'Illnesses you have now or have had' },
  { id: 'PAST_SURGICAL', key: 'psh', label: 'Past surgical history', hint: 'Operations and procedures' },
  { id: 'DRUG_HISTORY', key: 'dh', label: 'Drug history', hint: 'Current and past medicines' },
  { id: 'ALLERGIES', key: 'allergies', label: 'Allergies', hint: 'Medicines, foods and other' },
  { id: 'SOCIAL', key: 'sh', label: 'Social history', hint: 'Smoking, alcohol, work, home life' },
  { id: 'FAMILY', key: 'fh', label: 'Family history', hint: 'Illnesses that run in your family' },
  { id: 'LAB_RESULTS', key: 'labs', label: 'Lab results', hint: 'Blood, urine and other tests' },
  { id: 'INVESTIGATIONS', key: 'inv', label: 'Investigations', hint: 'Heart tracing, breathing tests, scopes' },
  { id: 'IMAGING', key: 'img', label: 'Imaging', hint: 'X-ray, ultrasound, CT and MRI' },
  { id: 'VACCINATIONS', key: 'vax', label: 'Vaccinations', hint: 'Every vaccine you have had' },
  { id: 'DOCUMENTS', key: 'docs', label: 'Letters and documents', hint: 'Sick notes, referrals, discharge letters' },
  { id: 'CONSULTATION_NOTE', key: 'notes', label: 'Consultation notes', hint: 'Notes written by your clinicians' },
];

@Injectable()
export class RecordsService {
  constructor(private readonly prisma: PrismaService) {}

  /** The full record: every section, current entries only (superseded ones are hidden). */
  async record(patientId: string) {
    const entries = await this.prisma.recordEntry.findMany({
      where: { patientId, supersededBy: null },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
    return SECTIONS.map((s) => {
      const items = entries.filter((e) => e.section === s.id);
      const out: { heading?: string; id?: string; title?: string; meta?: string | null; body?: string | null; chip?: string | null; tone?: string; action?: string | null }[] = [];
      let group: string | null = null;
      for (const e of items) {
        if (e.groupLabel && e.groupLabel !== group) {
          group = e.groupLabel;
          out.push({ heading: group });
        }
        const data = (e.data ?? {}) as { action?: string };
        out.push({ id: e.id, title: e.title, meta: e.meta, body: e.body, chip: e.chip, tone: e.tone, action: data.action ?? null });
      }
      return { id: s.key, section: s.id, label: s.label, hint: s.hint, count: items.length, items: out };
    }).filter((s) => s.section !== 'CONSULTATION_NOTE' || s.count > 0);
  }

  async accessLog(patientId: string) {
    const events = await this.prisma.auditEvent.findMany({ where: { patientId, actorType: 'clinician' }, orderBy: { createdAt: 'desc' }, take: 100 });
    const ids = [...new Set(events.map((e) => e.actorId).filter((x): x is string => !!x))];
    const clinicians = await this.prisma.clinician.findMany({ where: { userId: { in: ids } }, select: { userId: true, fullName: true } });
    const name = new Map(clinicians.map((c) => [c.userId, c.fullName]));
    return events.map((e) => ({ when: e.createdAt, who: (e.actorId && name.get(e.actorId)) ?? 'Clinician', action: e.action, what: e.resource, reason: e.reason }));
  }
}
