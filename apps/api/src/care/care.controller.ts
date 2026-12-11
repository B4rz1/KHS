import { Controller, Get, Module } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { CurrentUser, PatientOnly } from '../auth/decorators';
import type { AuthUser } from '../auth/auth.types';
import { ACTING_FOR_HEADER, ActingFor, PatientContext } from '../common/acting-for';
import { PrismaService } from '../prisma/prisma.service';
import { MODALITY_LABEL } from '../radiology/radiology.service';

/**
 * "My care": everything the patient is waiting for, in one place.
 * Referrals (and where they are), tests, scans, prescriptions and hospital stays.
 */
@ApiTags('patient')
@ApiBearerAuth()
@ApiHeader({ name: ACTING_FOR_HEADER, required: false })
@PatientOnly()
@Controller('me/care')
export class CareController {
  constructor(private readonly prisma: PrismaService, private readonly ctx: PatientContext) {}

  @Get()
  async care(@CurrentUser() user: AuthUser, @ActingFor() actingFor?: string) {
    const patientId = await this.ctx.resolve(user, actingFor);
    const [referrals, labs, scans, rx, admissions, ed] = await Promise.all([
      this.prisma.referral.findMany({ where: { patientId }, include: { toFacility: true, fromClinician: true }, orderBy: { createdAt: 'desc' }, take: 30 }),
      this.prisma.labOrder.findMany({ where: { patientId }, include: { lab: true, orderedBy: true }, orderBy: { createdAt: 'desc' }, take: 30 }),
      this.prisma.imagingOrder.findMany({ where: { patientId }, include: { centre: true, orderedBy: true }, orderBy: { createdAt: 'desc' }, take: 30 }),
      this.prisma.prescriptionRequest.findMany({ where: { patientId, status: { in: ['WAITING', 'APPROVED', 'READY'] } }, include: { pharmacy: true, items: { include: { prescription: true } } }, orderBy: { createdAt: 'desc' }, take: 20 }),
      this.prisma.admission.findMany({ where: { patientId }, include: { facility: true, ward: true, bed: true }, orderBy: { admittedAt: 'desc' }, take: 10 }),
      this.prisma.edVisit.findMany({ where: { patientId, status: { in: ['WAITING', 'IN_TREATMENT'] } }, include: { facility: true } }),
    ]);
    const days = (d: Date) => Math.max(0, Math.floor((Date.now() - d.getTime()) / 86400_000));
    return {
      referrals: referrals.map((r) => ({ id: r.id, reference: r.reference, specialty: r.specialty, to: r.toFacility.name, toCity: r.toFacility.city, by: r.fromClinician.fullName, urgency: r.urgency, status: r.status, response: r.response, createdAt: r.createdAt, decidedAt: r.decidedAt, waitingDays: days(r.createdAt) })),
      tests: labs.map((o) => ({ id: o.id, reference: o.reference, tests: o.tests, lab: o.lab.name, by: o.orderedBy.fullName, priority: o.priority, status: o.status, createdAt: o.createdAt, resultedAt: o.resultedAt })),
      scans: scans.map((o) => ({ id: o.id, reference: o.reference, modality: o.modality, label: MODALITY_LABEL[o.modality], bodyPart: o.bodyPart, centre: o.centre.name, by: o.orderedBy.fullName, priority: o.priority, status: o.status, scheduledAt: o.scheduledAt, createdAt: o.createdAt, reportedAt: o.reportedAt })),
      prescriptions: rx.map((r) => ({ id: r.id, status: r.status, pharmacy: r.pharmacy?.name ?? null, medicines: r.items.map((i) => `${i.prescription.medicationName} ${i.prescription.dose}`), createdAt: r.createdAt })),
      stays: admissions.map((a) => ({ id: a.id, reference: a.reference, hospital: a.facility.name, ward: a.ward.name, bed: a.bed?.label ?? null, reason: a.reason, status: a.status, admittedAt: a.admittedAt, dischargedAt: a.dischargedAt })),
      emergency: ed.map((v) => ({ id: v.id, hospital: v.facility.name, arrivedAt: v.arrivedAt, status: v.status, triage: v.triage })),
    };
  }
}

@Module({ controllers: [CareController] })
export class CareModule {}
