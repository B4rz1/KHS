import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { FacilityKind } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { StaffService } from '../staff/staff.service';
import { iraqDateLabel, reference } from '../staff/staff-role.guard';
import { ClinicianService } from '../clinician/clinician.service';
import type { AuthUser } from '../auth/auth.types';
import type { DiseaseNotificationDto, ImagingOrderDto, LabOrderDto, PrescribeDto, ReferralDecisionDto, ReferralDto } from './orders.dto';
import { MODALITY_LABEL } from '../radiology/radiology.service';

/** Clinical orders: electronic prescriptions, lab tests and referrals. */
@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly staff: StaffService,
    private readonly clinician: ClinicianService,
  ) {}

  private async requireCare(user: AuthUser, patientId: string) {
    if (!(await this.clinician.hasCareRelationship(user, patientId))) {
      throw new ForbiddenException({ code: 'NEEDS_BREAK_GLASS', message: 'You have no care relationship with this patient.' });
    }
  }

  /** Facilities a clinician can send to: pharmacies, labs, hospitals and clinics. */
  async directory(kind: string) {
    const kinds: FacilityKind[] = kind === 'pharmacy' ? ['PHARMACY'] : kind === 'lab' ? ['LAB'] : kind === 'imaging' ? ['IMAGING', 'HOSPITAL'] : ['HOSPITAL', 'CLINIC', 'HEALTH_CENTRE', 'IMAGING'];
    const rows = await this.prisma.facility.findMany({ where: { kind: { in: kinds }, active: true }, orderBy: [{ governorate: 'asc' }, { city: 'asc' }, { name: 'asc' }] });
    return rows.map((f) => ({ id: f.id, name: f.name, typeLabel: f.typeLabel, sector: f.sector, city: f.city, governorate: f.governorate }));
  }

  async prescribe(user: AuthUser, patientId: string, dto: PrescribeDto, ip?: string) {
    await this.requireCare(user, patientId);
    const patient = await this.prisma.patient.findUnique({ where: { id: patientId } });
    if (!patient) throw new NotFoundException();
    const pharmacyId = dto.pharmacyId ?? patient.nominatedPharmacyId;
    if (!pharmacyId) throw new BadRequestException('Choose a pharmacy');
    const pharmacy = await this.prisma.facility.findUnique({ where: { id: pharmacyId } });
    if (!pharmacy || pharmacy.kind !== 'PHARMACY') throw new BadRequestException('Choose a pharmacy');
    const { primary } = await this.staff.profile(user.profileId);
    const me = (await this.staff.profile(user.profileId)).clinician;

    const req = await this.prisma.$transaction(async (tx) => {
      const rx = [];
      for (const m of dto.medicines) {
        rx.push(await tx.prescription.create({
          data: { patientId, prescriberId: user.profileId, medicationName: m.name.trim(), dose: m.dose.trim(), quantity: m.quantity.trim(), instructions: m.instructions?.trim() || null, repeat: m.repeat ?? false, lastIssuedAt: new Date() },
        }));
      }
      const r = await tx.prescriptionRequest.create({
        data: { patientId, pharmacyId, source: 'NEW', status: 'APPROVED', decidedById: user.profileId, decidedAt: new Date(), items: { create: rx.map((p) => ({ prescriptionId: p.id })) } },
      });
      await tx.recordEntry.create({
        data: {
          patientId, section: 'DRUG_HISTORY', title: dto.medicines.map((m) => `${m.name} ${m.dose}`).join(', '),
          meta: `${iraqDateLabel()} · ${primary?.name ?? ''} · ${me.fullName}`, body: `Sent to ${pharmacy.name}`, chip: 'Current', tone: 'OK',
          occurredAt: new Date(), createdById: user.userId, sortOrder: -1,
        },
      });
      return r;
    });
    await this.audit.record({ actor: user, action: 'prescribe', resource: 'prescription-request', resourceId: req.id, patientId, ip });
    return { id: req.id, pharmacy: pharmacy.name };
  }

  async orderLab(user: AuthUser, patientId: string, dto: LabOrderDto, ip?: string) {
    await this.requireCare(user, patientId);
    const lab = await this.prisma.facility.findUnique({ where: { id: dto.labId } });
    if (!lab || lab.kind !== 'LAB') throw new BadRequestException('Choose a laboratory');
    const { primary } = await this.staff.profile(user.profileId);
    const o = await this.prisma.labOrder.create({
      data: {
        reference: reference('LAB'), patientId, orderedById: user.profileId, fromFacilityId: primary?.id ?? null, labId: lab.id,
        tests: dto.tests.map((t) => t.trim()).filter(Boolean), priority: dto.priority, clinicalNotes: dto.clinicalNotes?.trim() || null,
      },
    });
    await this.audit.record({ actor: user, action: 'order-lab', resource: 'lab-order', resourceId: o.id, patientId, ip });
    return { id: o.id, reference: o.reference, lab: lab.name };
  }

  async orderImaging(user: AuthUser, patientId: string, dto: ImagingOrderDto, ip?: string) {
    await this.requireCare(user, patientId);
    const centre = await this.prisma.facility.findUnique({ where: { id: dto.centreId } });
    if (!centre || !['IMAGING', 'HOSPITAL'].includes(centre.kind)) throw new BadRequestException('Choose an imaging department');
    if (dto.pregnancyStatus === 'PREGNANT' && ['XRAY', 'CT', 'FLUOROSCOPY', 'MAMMOGRAPHY'].includes(dto.modality)) {
      throw new BadRequestException('This scan uses X-rays and the patient is pregnant. Discuss with a radiologist or choose ultrasound or MRI.');
    }
    const { primary } = await this.staff.profile(user.profileId);
    const o = await this.prisma.imagingOrder.create({
      data: {
        reference: reference('RAD'), patientId, orderedById: user.profileId, fromFacilityId: primary?.id ?? null, centreId: centre.id, modality: dto.modality,
        bodyPart: dto.bodyPart.trim(), clinicalQuestion: dto.clinicalQuestion.trim(), priority: dto.priority, contrast: !!dto.contrast, pregnancyStatus: dto.pregnancyStatus ?? null,
      },
    });
    await this.audit.record({ actor: user, action: 'order-imaging', resource: 'imaging-order', resourceId: o.id, patientId, ip });
    return { id: o.id, reference: o.reference, centre: centre.name };
  }

  /** Report a notifiable disease to the Directorate of Health (public health surveillance). */
  async notifyDisease(user: AuthUser, patientId: string, dto: DiseaseNotificationDto, ip?: string) {
    await this.requireCare(user, patientId);
    const { primary } = await this.staff.profile(user.profileId);
    if (!primary) throw new BadRequestException('Your account is not linked to a facility');
    const n = await this.prisma.diseaseNotification.create({
      data: {
        reference: reference('NOT'), disease: dto.disease, certainty: dto.certainty, patientId, facilityId: primary.id, reportedById: user.profileId,
        governorate: primary.governorate, onsetDate: dto.onsetDate ? new Date(dto.onsetDate) : null, notes: dto.notes?.trim() || null,
      },
    });
    await this.audit.record({ actor: user, action: 'notify', resource: 'disease-notification', resourceId: n.id, patientId, ip });
    return { id: n.id, reference: n.reference, governorate: n.governorate };
  }

  async refer(user: AuthUser, patientId: string, dto: ReferralDto, ip?: string) {
    await this.requireCare(user, patientId);
    const to = await this.prisma.facility.findUnique({ where: { id: dto.toFacilityId } });
    if (!to || to.kind === 'PHARMACY' || to.kind === 'LAB') throw new BadRequestException('Choose a hospital or clinic');
    const { primary, clinician: me } = await this.staff.profile(user.profileId);
    const r = await this.prisma.$transaction(async (tx) => {
      const ref = await tx.referral.create({
        data: { reference: reference('REF'), patientId, fromClinicianId: user.profileId, fromFacilityId: primary?.id ?? null, toFacilityId: to.id, specialty: dto.specialty.trim(), reason: dto.reason.trim(), urgency: dto.urgency },
      });
      await tx.recordEntry.create({
        data: {
          patientId, section: 'DOCUMENTS', title: `Referral to ${dto.specialty.trim()}, ${to.name}`,
          meta: `${iraqDateLabel()} · ${primary?.name ?? ''} · ${me.fullName}`, body: dto.reason.trim(), chip: dto.urgency === 'URGENT' ? 'Urgent' : 'Referral', tone: dto.urgency === 'URGENT' ? 'BAD' : 'NEUTRAL',
          occurredAt: new Date(), createdById: user.userId, sortOrder: -1, data: { referralId: ref.id },
        },
      });
      return ref;
    });
    await this.audit.record({ actor: user, action: 'refer', resource: 'referral', resourceId: r.id, patientId, ip });
    return { id: r.id, reference: r.reference, to: to.name };
  }

  /** Everything ordered for a patient: lab tests, referrals and electronic prescriptions. */
  async patientOrders(user: AuthUser, patientId: string) {
    await this.requireCare(user, patientId);
    const [labs, refs, rx, scans] = await Promise.all([
      this.prisma.labOrder.findMany({ where: { patientId }, include: { lab: true, orderedBy: true }, orderBy: { createdAt: 'desc' }, take: 20 }),
      this.prisma.referral.findMany({ where: { patientId }, include: { toFacility: true, fromClinician: true }, orderBy: { createdAt: 'desc' }, take: 20 }),
      this.prisma.prescriptionRequest.findMany({ where: { patientId }, include: { pharmacy: true, items: { include: { prescription: true } } }, orderBy: { createdAt: 'desc' }, take: 20 }),
      this.prisma.imagingOrder.findMany({ where: { patientId }, include: { centre: true }, orderBy: { createdAt: 'desc' }, take: 20 }),
    ]);
    return {
      labs: labs.map((o) => ({ id: o.id, reference: o.reference, tests: o.tests, status: o.status, priority: o.priority, lab: o.lab.name, by: o.orderedBy.fullName, createdAt: o.createdAt, results: o.results })),
      referrals: refs.map((r) => ({ id: r.id, reference: r.reference, specialty: r.specialty, to: r.toFacility.name, status: r.status, urgency: r.urgency, by: r.fromClinician.fullName, createdAt: r.createdAt })),
      imaging: scans.map((o) => ({ id: o.id, reference: o.reference, modality: MODALITY_LABEL[o.modality], bodyPart: o.bodyPart, status: o.status, priority: o.priority, centre: o.centre.name, createdAt: o.createdAt, impression: o.impression, critical: o.critical })),
      prescriptions: rx.map((r) => ({ id: r.id, status: r.status, source: r.source, pharmacy: r.pharmacy?.name ?? null, createdAt: r.createdAt, medicines: r.items.map((i) => `${i.prescription.medicationName} ${i.prescription.dose}`) })),
    };
  }

  /** Referrals sent to the clinician's hospitals and clinics. */
  async incomingReferrals(clinicianId: string, status: string) {
    const { facilityIds } = await this.staff.profile(clinicianId);
    const rows = await this.prisma.referral.findMany({
      where: { toFacilityId: { in: facilityIds }, ...(status === 'open' ? { status: 'SENT' } : status === 'done' ? { status: { in: ['ACCEPTED', 'DECLINED'] } } : {}) },
      include: { patient: true, fromClinician: true, fromFacility: true, toFacility: true, decidedBy: true },
      orderBy: [{ urgency: 'desc' }, { createdAt: 'asc' }],
      take: 100,
    });
    return rows.map((r) => ({
      id: r.id, reference: r.reference, specialty: r.specialty, reason: r.reason, urgency: r.urgency, status: r.status, response: r.response, createdAt: r.createdAt, decidedAt: r.decidedAt,
      from: { clinician: r.fromClinician.fullName, facility: r.fromFacility?.name ?? null },
      to: r.toFacility.name, decidedBy: r.decidedBy?.fullName ?? null,
      patient: { id: r.patient.id, fullName: r.patient.fullName, khsId: r.patient.khsId, dateOfBirth: r.patient.dateOfBirth.toISOString().slice(0, 10) },
    }));
  }

  async decideReferral(user: AuthUser, id: string, dto: ReferralDecisionDto, ip?: string) {
    const { facilityIds } = await this.staff.profile(user.profileId);
    const r = await this.prisma.referral.findUnique({ where: { id } });
    if (!r || !facilityIds.includes(r.toFacilityId)) throw new NotFoundException();
    if (r.status !== 'SENT') throw new BadRequestException('This referral has already been answered');
    const accepted = dto.decision === 'ACCEPT';
    await this.prisma.$transaction(async (tx) => {
      await tx.referral.update({ where: { id }, data: { status: accepted ? 'ACCEPTED' : 'DECLINED', response: dto.response?.trim() || null, decidedById: user.profileId, decidedAt: new Date() } });
      // Accepting gives the receiving facility a care relationship (via the conversation) and tells the patient.
      const convo =
        (await tx.conversation.findFirst({ where: { patientId: r.patientId, facilityId: r.toFacilityId } })) ??
        (await tx.conversation.create({ data: { patientId: r.patientId, facilityId: r.toFacilityId } }));
      await tx.message.create({
        data: {
          conversationId: convo.id, senderType: 'FACILITY', senderClinicianId: user.profileId,
          body: accepted ? `We have received your referral for ${r.specialty}. You can now book an appointment with us in the app.` : `We could not accept your referral for ${r.specialty}. Your doctor has been told and will discuss other options with you.`,
        },
      });
      await tx.conversation.update({ where: { id: convo.id }, data: { updatedAt: new Date() } });
    });
    await this.audit.record({ actor: user, action: accepted ? 'accept-referral' : 'decline-referral', resource: 'referral', resourceId: id, patientId: r.patientId, ip });
    return { id, status: accepted ? 'ACCEPTED' : 'DECLINED' };
  }
}
