import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { ImagingStatus, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { StaffService } from '../staff/staff.service';
import { iraqDateLabel } from '../staff/staff-role.guard';
import { messagePatient, patientBrief } from '../staff/notify';
import type { AuthUser } from '../auth/auth.types';
import type { PerformDto, ReportDto, ScheduleDto } from './radiology.dto';

export const MODALITY_LABEL: Record<string, string> = { XRAY: 'X-ray', CT: 'CT scan', MRI: 'MRI scan', ULTRASOUND: 'Ultrasound', MAMMOGRAPHY: 'Mammogram', FLUOROSCOPY: 'Fluoroscopy' };
const STATUS: Record<string, ImagingStatus[]> = { ordered: ['ORDERED'], scheduled: ['SCHEDULED'], performed: ['PERFORMED'], reported: ['REPORTED'] };

type Row = Prisma.ImagingOrderGetPayload<{ include: { patient: true; orderedBy: true; fromFacility: true; reportedBy: true } }>;
export function imagingView(o: Row) {
  return {
    id: o.id, reference: o.reference, modality: o.modality, modalityLabel: MODALITY_LABEL[o.modality], bodyPart: o.bodyPart, clinicalQuestion: o.clinicalQuestion,
    priority: o.priority, contrast: o.contrast, pregnancyStatus: o.pregnancyStatus, status: o.status, createdAt: o.createdAt, scheduledAt: o.scheduledAt, performedAt: o.performedAt,
    radiationDose: o.radiationDose, findings: o.findings, impression: o.impression, critical: o.critical, reportedAt: o.reportedAt, reportedBy: o.reportedBy?.fullName ?? null,
    orderedBy: o.orderedBy.fullName, from: o.fromFacility?.name ?? null, patient: patientBrief(o.patient),
  };
}

/** Radiology department: worklist, booking, examination and reporting. Reports are filed in the patient's record. */
@Injectable()
export class RadiologyService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService, private readonly staff: StaffService) {}

  async summary(clinicianId: string) {
    const { facilityIds, primary } = await this.staff.profile(clinicianId);
    const counts = await this.prisma.imagingOrder.groupBy({ by: ['status'], where: { centreId: { in: facilityIds } }, _count: true });
    const n = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;
    const urgent = await this.prisma.imagingOrder.count({ where: { centreId: { in: facilityIds }, priority: 'URGENT', status: { in: ['ORDERED', 'SCHEDULED', 'PERFORMED'] } } });
    return { centre: primary ? { id: primary.id, name: primary.name, city: primary.city } : null, ordered: n('ORDERED'), scheduled: n('SCHEDULED'), performed: n('PERFORMED'), reported: n('REPORTED'), urgent };
  }

  async list(clinicianId: string, status: string, q: string) {
    const { facilityIds } = await this.staff.profile(clinicianId);
    const term = q.trim();
    const rows = await this.prisma.imagingOrder.findMany({
      where: {
        centreId: { in: facilityIds },
        status: { in: STATUS[status] ?? STATUS.ordered! },
        ...(term ? { OR: [{ reference: term.toUpperCase() }, { bodyPart: { contains: term, mode: 'insensitive' } }, { patient: { OR: [{ fullName: { contains: term, mode: 'insensitive' } }, { khsId: term.toUpperCase() }] } }] } : {}),
      },
      include: { patient: true, orderedBy: true, fromFacility: true, reportedBy: true },
      orderBy: status === 'reported' ? [{ reportedAt: 'desc' }] : status === 'scheduled' ? [{ scheduledAt: 'asc' }] : [{ priority: 'desc' }, { createdAt: 'asc' }],
      take: 100,
    });
    return rows.map(imagingView);
  }

  private async find(user: AuthUser, id: string) {
    const { facilityIds } = await this.staff.profile(user.profileId);
    const o = await this.prisma.imagingOrder.findUnique({ where: { id }, include: { patient: true, orderedBy: true, fromFacility: true, reportedBy: true, centre: true } });
    if (!o || !facilityIds.includes(o.centreId)) throw new NotFoundException();
    return o;
  }

  async one(user: AuthUser, id: string, ip?: string) {
    const o = await this.find(user, id);
    await this.audit.record({ actor: user, action: 'read', resource: 'imaging-order', resourceId: id, patientId: o.patientId, ip });
    return imagingView(o);
  }

  async schedule(user: AuthUser, id: string, dto: ScheduleDto, ip?: string) {
    const o = await this.find(user, id);
    if (!['ORDERED', 'SCHEDULED'].includes(o.status)) throw new BadRequestException('This scan has already been done');
    const at = new Date(dto.at);
    await this.prisma.$transaction(async (tx) => {
      await tx.imagingOrder.update({ where: { id }, data: { status: 'SCHEDULED', scheduledAt: at } });
      await messagePatient(tx, o.patientId, o.centreId, user.profileId, `Your ${MODALITY_LABEL[o.modality]} (${o.bodyPart}) is booked. Please come to ${o.centre.name} at the time shown in your appointments, with your KHS number. Reference ${o.reference}.`);
    });
    await this.audit.record({ actor: user, action: 'schedule', resource: 'imaging-order', resourceId: id, patientId: o.patientId, ip });
    return { id, status: 'SCHEDULED', scheduledAt: at };
  }

  async perform(user: AuthUser, id: string, dto: PerformDto, ip?: string) {
    const o = await this.find(user, id);
    if (!['ORDERED', 'SCHEDULED'].includes(o.status)) throw new BadRequestException('This scan has already been done');
    await this.prisma.imagingOrder.update({ where: { id }, data: { status: 'PERFORMED', performedAt: new Date(), radiationDose: dto.radiationDose?.trim() || null } });
    await this.audit.record({ actor: user, action: 'perform', resource: 'imaging-order', resourceId: id, patientId: o.patientId, ip });
    return { id, status: 'PERFORMED' };
  }

  async report(user: AuthUser, id: string, dto: ReportDto, ip?: string) {
    const o = await this.find(user, id);
    if (o.status !== 'PERFORMED') throw new BadRequestException(o.status === 'REPORTED' ? 'This scan has already been reported' : 'Record the scan as done first');
    const title = `${MODALITY_LABEL[o.modality]}: ${o.bodyPart}`;
    await this.prisma.$transaction(async (tx) => {
      await tx.imagingOrder.update({ where: { id }, data: { status: 'REPORTED', findings: dto.findings.trim(), impression: dto.impression.trim(), critical: !!dto.critical, reportedAt: new Date(), reportedById: user.profileId } });
      await tx.recordEntry.create({
        data: {
          patientId: o.patientId, section: 'IMAGING', title, meta: `${iraqDateLabel()} · ${o.centre.name} · ${o.reference}`,
          body: [`Findings: ${dto.findings.trim()}`, `Conclusion: ${dto.impression.trim()}`].join('\n'),
          chip: dto.critical ? 'Urgent finding' : 'Reported', tone: dto.critical ? 'BAD' : 'OK', occurredAt: new Date(), createdById: user.userId, sortOrder: -1,
          data: { imagingOrderId: id },
        },
      });
      await messagePatient(tx, o.patientId, o.centreId, user.profileId, `The report for your ${MODALITY_LABEL[o.modality]} is ready. You can read it in your health record under Imaging. Your doctor will discuss it with you.`);
      if (dto.critical && o.fromFacilityId) {
        // Urgent finding: tell the referring team straight away through their conversation with the patient.
        await messagePatient(tx, o.patientId, o.fromFacilityId, user.profileId, `URGENT imaging finding (${o.reference}, ${title}) for the care team: ${dto.impression.trim()}`);
      }
    });
    await this.audit.record({ actor: user, action: 'report', resource: 'imaging-order', resourceId: id, patientId: o.patientId, ip });
    return { id, status: 'REPORTED' };
  }
}
