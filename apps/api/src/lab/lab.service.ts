import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { StaffService } from '../staff/staff.service';
import { iraqDateLabel } from '../staff/staff-role.guard';
import type { AuthUser } from '../auth/auth.types';
import type { EnterResultsDto } from './lab.dto';

const STATUS: Record<string, ('ORDERED' | 'SAMPLE_TAKEN' | 'RESULTED')[]> = { ordered: ['ORDERED'], sample: ['SAMPLE_TAKEN'], resulted: ['RESULTED'] };

type OrderWithRefs = Prisma.LabOrderGetPayload<{ include: { patient: true; orderedBy: true; fromFacility: true } }>;

function view(o: OrderWithRefs) {
  return {
    id: o.id,
    reference: o.reference,
    status: o.status,
    priority: o.priority,
    tests: o.tests,
    clinicalNotes: o.clinicalNotes,
    createdAt: o.createdAt,
    sampleTakenAt: o.sampleTakenAt,
    resultedAt: o.resultedAt,
    results: (o.results ?? null) as { test: string; value: string; unit?: string; range?: string; flag: string }[] | null,
    resultComment: o.resultComment,
    orderedBy: o.orderedBy.fullName,
    from: o.fromFacility?.name ?? null,
    patient: { id: o.patient.id, fullName: o.patient.fullName, khsId: o.patient.khsId, dateOfBirth: o.patient.dateOfBirth.toISOString().slice(0, 10), sex: o.patient.sex },
  };
}

/** Laboratory portal: worklist, sample collection and result entry. Results are filed in the patient's record. */
@Injectable()
export class LabService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService, private readonly staff: StaffService) {}

  async summary(clinicianId: string) {
    const { facilityIds, primary } = await this.staff.profile(clinicianId);
    const counts = await this.prisma.labOrder.groupBy({ by: ['status'], where: { labId: { in: facilityIds } }, _count: true });
    const n = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;
    const urgent = await this.prisma.labOrder.count({ where: { labId: { in: facilityIds }, priority: 'URGENT', status: { in: ['ORDERED', 'SAMPLE_TAKEN'] } } });
    return { lab: primary ? { id: primary.id, name: primary.name, city: primary.city } : null, ordered: n('ORDERED'), sample: n('SAMPLE_TAKEN'), resulted: n('RESULTED'), urgent };
  }

  async list(clinicianId: string, status: string, q: string) {
    const { facilityIds } = await this.staff.profile(clinicianId);
    const term = q.trim();
    const rows = await this.prisma.labOrder.findMany({
      where: {
        labId: { in: facilityIds },
        status: { in: STATUS[status] ?? STATUS.ordered! },
        ...(term ? { OR: [{ reference: term.toUpperCase() }, { patient: { OR: [{ fullName: { contains: term, mode: 'insensitive' } }, { khsId: term.toUpperCase() }] } }] } : {}),
      },
      include: { patient: true, orderedBy: true, fromFacility: true },
      orderBy: status === 'resulted' ? [{ resultedAt: 'desc' }] : [{ priority: 'desc' }, { createdAt: 'asc' }],
      take: 100,
    });
    return rows.map(view);
  }

  private async find(user: AuthUser, id: string) {
    const { facilityIds } = await this.staff.profile(user.profileId);
    const o = await this.prisma.labOrder.findUnique({ where: { id }, include: { patient: true, orderedBy: true, fromFacility: true, lab: true } });
    if (!o || !facilityIds.includes(o.labId)) throw new NotFoundException();
    return o;
  }

  async one(user: AuthUser, id: string, ip?: string) {
    const o = await this.find(user, id);
    await this.audit.record({ actor: user, action: 'read', resource: 'lab-order', resourceId: id, patientId: o.patientId, ip });
    return view(o);
  }

  async sample(user: AuthUser, id: string, ip?: string) {
    const o = await this.find(user, id);
    if (o.status !== 'ORDERED') throw new BadRequestException('The sample has already been taken');
    await this.prisma.labOrder.update({ where: { id }, data: { status: 'SAMPLE_TAKEN', sampleTakenAt: new Date() } });
    await this.audit.record({ actor: user, action: 'sample', resource: 'lab-order', resourceId: id, patientId: o.patientId, ip });
    return { id, status: 'SAMPLE_TAKEN' };
  }

  async results(user: AuthUser, id: string, dto: EnterResultsDto, ip?: string) {
    const o = await this.find(user, id);
    if (o.status === 'RESULTED') throw new BadRequestException('Results have already been sent');
    if (o.status === 'CANCELLED') throw new BadRequestException('This order was cancelled');
    const abnormal = dto.results.some((r) => r.flag !== 'NORMAL');
    const results = dto.results.map((r) => ({ test: r.test.trim(), value: r.value.trim(), unit: r.unit?.trim() || undefined, range: r.range?.trim() || undefined, flag: r.flag }));
    await this.prisma.$transaction(async (tx) => {
      await tx.labOrder.update({
        where: { id },
        data: { status: 'RESULTED', results, resultComment: dto.comment?.trim() || null, resultedAt: new Date(), resultedById: user.profileId, sampleTakenAt: o.sampleTakenAt ?? new Date() },
      });
      // File the result in the patient's record (Lab results section), newest first.
      await tx.recordEntry.create({
        data: {
          patientId: o.patientId,
          section: 'LAB_RESULTS',
          title: o.tests.join(', '),
          meta: `${iraqDateLabel()} · ${o.lab.name} · ${o.reference}`,
          body: [...results.map((r) => `${r.test}: ${r.value}${r.unit ? ` ${r.unit}` : ''}${r.range ? ` (normal ${r.range})` : ''}${r.flag !== 'NORMAL' ? ` [${r.flag}]` : ''}`), dto.comment?.trim()].filter(Boolean).join('\n'),
          chip: abnormal ? 'Abnormal' : 'Normal',
          tone: abnormal ? 'BAD' : 'OK',
          occurredAt: new Date(),
          createdById: user.userId,
          sortOrder: -1,
          data: { labOrderId: id, results },
        },
      });
      // Let the patient know, from the lab, without putting results in the message itself.
      const convo =
        (await tx.conversation.findFirst({ where: { patientId: o.patientId, facilityId: o.labId } })) ??
        (await tx.conversation.create({ data: { patientId: o.patientId, facilityId: o.labId } }));
      await tx.message.create({ data: { conversationId: convo.id, senderType: 'FACILITY', senderClinicianId: user.profileId, body: 'Your test results are ready. You can see them in your health record under Lab results.' } });
      await tx.conversation.update({ where: { id: convo.id }, data: { updatedAt: new Date() } });
    });
    await this.audit.record({ actor: user, action: 'result', resource: 'lab-order', resourceId: id, patientId: o.patientId, ip });
    return { id, status: 'RESULTED' };
  }
}
