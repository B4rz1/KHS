import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { EdStatus } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { StaffService } from '../staff/staff.service';
import { ClinicianService } from '../clinician/clinician.service';
import { iraqDateLabel, reference } from '../staff/staff-role.guard';
import { messagePatient, patientBrief } from '../staff/notify';
import type { AuthUser } from '../auth/auth.types';
import type { AdmitDto, ArrivalDto, DischargeDto, EdDischargeDto, ElectiveAdmitDto, MoveDto, TriageDto } from './hospital.dto';

const ACTIVE: EdStatus[] = ['WAITING', 'IN_TREATMENT'];
/** Maximum wait to be seen, in minutes, for each triage category. */
export const TRIAGE_TARGET = { 1: 0, 2: 10, 3: 60, 4: 120, 5: 240 } as Record<number, number>;

/** Hospital operations: emergency department board, wards and beds, admissions and discharge. */
@Injectable()
export class HospitalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly staff: StaffService,
    private readonly clinician: ClinicianService,
  ) {}

  private async hospital(clinicianId: string) {
    const { primary, facilityIds } = await this.staff.profile(clinicianId);
    if (!primary) throw new ForbiddenException('Your account is not linked to a hospital');
    return { hospital: primary, facilityIds };
  }

  async summary(clinicianId: string) {
    const { hospital } = await this.hospital(clinicianId);
    const [beds, occupied, waiting, treating, admittedToday, dischargedToday] = await Promise.all([
      this.prisma.bed.count({ where: { ward: { facilityId: hospital.id } } }),
      this.prisma.admission.count({ where: { facilityId: hospital.id, status: 'ADMITTED', bedId: { not: null } } }),
      this.prisma.edVisit.findMany({ where: { facilityId: hospital.id, status: 'WAITING' }, select: { arrivedAt: true, triage: true } }),
      this.prisma.edVisit.count({ where: { facilityId: hospital.id, status: 'IN_TREATMENT' } }),
      this.prisma.admission.count({ where: { facilityId: hospital.id, admittedAt: { gt: new Date(Date.now() - 86400_000) } } }),
      this.prisma.admission.count({ where: { facilityId: hospital.id, dischargedAt: { gt: new Date(Date.now() - 86400_000) } } }),
    ]);
    const now = Date.now();
    const longestWait = waiting.reduce((m, v) => Math.max(m, Math.round((now - v.arrivedAt.getTime()) / 60000)), 0);
    const overTarget = waiting.filter((v) => v.triage && (now - v.arrivedAt.getTime()) / 60000 > (TRIAGE_TARGET[v.triage] ?? 240)).length;
    return {
      hospital: { id: hospital.id, name: hospital.name, city: hospital.city, kind: hospital.kind },
      beds, occupied, free: beds - occupied, waiting: waiting.length, notTriaged: waiting.filter((v) => !v.triage).length, treating, longestWait, overTarget, admittedToday, dischargedToday,
    };
  }

  // ---------- Emergency department ----------

  async edBoard(clinicianId: string, scope: string) {
    const { hospital } = await this.hospital(clinicianId);
    const rows = await this.prisma.edVisit.findMany({
      where: { facilityId: hospital.id, ...(scope === 'done' ? { status: { notIn: ACTIVE }, outcomeAt: { gt: new Date(Date.now() - 2 * 86400_000) } } : { status: { in: ACTIVE } }) },
      include: { patient: true, seenBy: true, admission: { include: { ward: true, bed: true } } },
      orderBy: scope === 'done' ? [{ outcomeAt: 'desc' }] : [{ arrivedAt: 'asc' }],
      take: 100,
    });
    const now = Date.now();
    const view = rows.map((v) => ({
      id: v.id, reference: v.reference, arrivedAt: v.arrivedAt, arrivalMode: v.arrivalMode, complaint: v.complaint, triage: v.triage, observations: v.observations, status: v.status,
      waitedMinutes: Math.round(((v.seenAt ?? v.outcomeAt ?? new Date()).getTime() - v.arrivedAt.getTime()) / 60000),
      overTarget: v.status === 'WAITING' && !!v.triage && (now - v.arrivedAt.getTime()) / 60000 > (TRIAGE_TARGET[v.triage] ?? 240),
      seenBy: v.seenBy?.fullName ?? null, outcomeNote: v.outcomeNote, outcomeAt: v.outcomeAt,
      admittedTo: v.admission ? `${v.admission.ward.name}${v.admission.bed ? `, bed ${v.admission.bed.label}` : ''}` : null,
      patient: { ...patientBrief(v.patient), bloodType: v.patient.bloodType },
    }));
    // Untriaged first, then most urgent category, then longest wait.
    if (scope !== 'done') view.sort((a, b) => (a.triage ?? 0) - (b.triage ?? 0) || +a.arrivedAt - +b.arrivedAt);
    return view;
  }

  async arrival(user: AuthUser, dto: ArrivalDto, ip?: string) {
    const { hospital } = await this.hospital(user.profileId);
    const id = dto.identifier.replace(/\s+/g, '').toUpperCase();
    const patient = await this.prisma.patient.findFirst({ where: { OR: [{ khsId: id }, { nationalIdNumber: id }, { phone: id }] } });
    if (!patient) throw new NotFoundException('No KHS record for these details. Check the number, or register the patient first.');
    const open = await this.prisma.edVisit.findFirst({ where: { patientId: patient.id, facilityId: hospital.id, status: { in: ACTIVE } } });
    if (open) throw new BadRequestException('This patient is already in the emergency department');
    const v = await this.prisma.edVisit.create({ data: { reference: reference('ED'), patientId: patient.id, facilityId: hospital.id, arrivalMode: dto.arrivalMode, complaint: dto.complaint.trim() } });
    await this.audit.record({ actor: user, action: 'create', resource: 'ed-visit', resourceId: v.id, patientId: patient.id, ip });
    return { id: v.id, reference: v.reference, patient: patientBrief(patient) };
  }

  private async edVisit(user: AuthUser, id: string) {
    const { hospital } = await this.hospital(user.profileId);
    const v = await this.prisma.edVisit.findUnique({ where: { id }, include: { patient: true } });
    if (!v || v.facilityId !== hospital.id) throw new NotFoundException();
    return { v, hospital };
  }

  async triage(user: AuthUser, id: string, dto: TriageDto, ip?: string) {
    const { v } = await this.edVisit(user, id);
    if (!ACTIVE.includes(v.status)) throw new BadRequestException('This visit has ended');
    await this.prisma.edVisit.update({ where: { id }, data: { triage: dto.triage, observations: dto.observations ? { ...dto.observations, at: new Date().toISOString() } : undefined } });
    await this.audit.record({ actor: user, action: 'triage', resource: 'ed-visit', resourceId: id, patientId: v.patientId, ip });
    return { id, triage: dto.triage };
  }

  async seen(user: AuthUser, id: string, ip?: string) {
    const { v } = await this.edVisit(user, id);
    if (v.status !== 'WAITING') throw new BadRequestException('This patient is already being seen');
    await this.prisma.edVisit.update({ where: { id }, data: { status: 'IN_TREATMENT', seenAt: new Date(), seenById: user.profileId } });
    await this.audit.record({ actor: user, action: 'update', resource: 'ed-visit', resourceId: id, patientId: v.patientId, ip });
    return { id, status: 'IN_TREATMENT' };
  }

  async edDischarge(user: AuthUser, id: string, dto: EdDischargeDto, ip?: string) {
    const { v, hospital } = await this.edVisit(user, id);
    if (!ACTIVE.includes(v.status)) throw new BadRequestException('This visit has ended');
    await this.prisma.$transaction(async (tx) => {
      await tx.edVisit.update({ where: { id }, data: { status: 'DISCHARGED', outcomeAt: new Date(), outcomeNote: dto.note.trim(), seenAt: v.seenAt ?? new Date(), seenById: v.seenById ?? user.profileId } });
      await tx.recordEntry.create({
        data: { patientId: v.patientId, section: 'VISITS', title: `Emergency department: ${v.complaint}`, meta: `${iraqDateLabel()} · ${hospital.name} · ${v.reference}`, body: dto.note.trim(), chip: 'Discharged home', tone: 'NEUTRAL', occurredAt: new Date(), createdById: user.userId, sortOrder: -1 },
      });
    });
    await this.audit.record({ actor: user, action: 'discharge', resource: 'ed-visit', resourceId: id, patientId: v.patientId, ip });
    return { id, status: 'DISCHARGED' };
  }

  async edAdmit(user: AuthUser, id: string, dto: AdmitDto, ip?: string) {
    const { v, hospital } = await this.edVisit(user, id);
    if (!ACTIVE.includes(v.status)) throw new BadRequestException('This visit has ended');
    const admission = await this.admitInto(user, hospital.id, v.patientId, dto, 'EMERGENCY');
    await this.prisma.edVisit.update({ where: { id }, data: { status: 'ADMITTED', outcomeAt: new Date(), outcomeNote: dto.reason.trim(), admissionId: admission.id, seenAt: v.seenAt ?? new Date(), seenById: v.seenById ?? user.profileId } });
    await this.audit.record({ actor: user, action: 'admit', resource: 'admission', resourceId: admission.id, patientId: v.patientId, ip });
    return { id: admission.id, reference: admission.reference };
  }

  // ---------- Wards ----------

  private async admitInto(user: AuthUser, facilityId: string, patientId: string, dto: AdmitDto, source: string) {
    const ward = await this.prisma.ward.findUnique({ where: { id: dto.wardId } });
    if (!ward || ward.facilityId !== facilityId) throw new BadRequestException('Choose a ward in this hospital');
    if (await this.prisma.admission.count({ where: { patientId, status: 'ADMITTED' } })) throw new BadRequestException('This patient is already admitted');
    if (dto.bedId) {
      const bed = await this.prisma.bed.findUnique({ where: { id: dto.bedId } });
      if (!bed || bed.wardId !== ward.id) throw new BadRequestException('Choose a bed on this ward');
      if (await this.prisma.admission.count({ where: { bedId: dto.bedId, status: 'ADMITTED' } })) throw new BadRequestException('That bed is taken');
    }
    return this.prisma.admission.create({
      data: { reference: reference('ADM'), patientId, facilityId, wardId: ward.id, bedId: dto.bedId ?? null, attendingId: user.profileId, source, reason: dto.reason.trim() },
    });
  }

  async wards(clinicianId: string) {
    const { hospital } = await this.hospital(clinicianId);
    const wards = await this.prisma.ward.findMany({
      where: { facilityId: hospital.id },
      include: { beds: { orderBy: { label: 'asc' } }, admissions: { where: { status: 'ADMITTED' }, include: { patient: true, attending: true } } },
      orderBy: { name: 'asc' },
    });
    const now = Date.now();
    return wards.map((w) => {
      const adm = (a: (typeof w.admissions)[number]) => ({
        id: a.id, reference: a.reference, reason: a.reason, source: a.source, admittedAt: a.admittedAt, days: Math.max(0, Math.floor((now - a.admittedAt.getTime()) / 86400_000)),
        attending: a.attending?.fullName ?? null, patient: { ...patientBrief(a.patient), bloodType: a.patient.bloodType },
      });
      return {
        id: w.id, name: w.name, specialty: w.specialty,
        beds: w.beds.map((b) => { const a = w.admissions.find((x) => x.bedId === b.id); return { id: b.id, label: b.label, admission: a ? adm(a) : null }; }),
        waitingForBed: w.admissions.filter((a) => !a.bedId).map(adm),
      };
    });
  }

  async electiveAdmit(user: AuthUser, dto: ElectiveAdmitDto, ip?: string) {
    const { hospital } = await this.hospital(user.profileId);
    if (!(await this.clinician.hasCareRelationship(user, dto.patientId))) throw new ForbiddenException({ code: 'NEEDS_BREAK_GLASS', message: 'You have no care relationship with this patient.' });
    const a = await this.admitInto(user, hospital.id, dto.patientId, dto, dto.source);
    await this.audit.record({ actor: user, action: 'admit', resource: 'admission', resourceId: a.id, patientId: dto.patientId, ip });
    return { id: a.id, reference: a.reference };
  }

  private async admission(user: AuthUser, id: string) {
    const { hospital } = await this.hospital(user.profileId);
    const a = await this.prisma.admission.findUnique({ where: { id }, include: { ward: true } });
    if (!a || a.facilityId !== hospital.id) throw new NotFoundException();
    return { a, hospital };
  }

  async move(user: AuthUser, id: string, dto: MoveDto, ip?: string) {
    const { a } = await this.admission(user, id);
    if (a.status !== 'ADMITTED') throw new BadRequestException('This patient has been discharged');
    const bed = await this.prisma.bed.findUnique({ where: { id: dto.bedId }, include: { ward: true } });
    if (!bed || bed.ward.facilityId !== a.facilityId) throw new BadRequestException('Choose a bed in this hospital');
    if (await this.prisma.admission.count({ where: { bedId: bed.id, status: 'ADMITTED' } })) throw new BadRequestException('That bed is taken');
    await this.prisma.admission.update({ where: { id }, data: { bedId: bed.id, wardId: bed.wardId } });
    await this.audit.record({ actor: user, action: 'update', resource: 'admission', resourceId: id, patientId: a.patientId, ip });
    return { id, bed: bed.label, ward: bed.ward.name };
  }

  async discharge(user: AuthUser, id: string, dto: DischargeDto, ip?: string) {
    const { a, hospital } = await this.admission(user, id);
    if (a.status !== 'ADMITTED') throw new BadRequestException('This patient has already been discharged');
    const days = Math.max(1, Math.ceil((Date.now() - a.admittedAt.getTime()) / 86400_000));
    await this.prisma.$transaction(async (tx) => {
      await tx.admission.update({ where: { id }, data: { status: 'DISCHARGED', dischargedAt: new Date(), dischargeSummary: dto.summary.trim() } });
      await tx.recordEntry.create({
        data: {
          patientId: a.patientId, section: 'DOCUMENTS', title: `Discharge summary: ${a.ward.name}`, meta: `${iraqDateLabel()} · ${hospital.name} · ${a.reference}`,
          body: `Admitted ${iraqDateLabel(a.admittedAt)} (${days} day${days === 1 ? '' : 's'}). Reason: ${a.reason}\n\n${dto.summary.trim()}`, chip: 'Discharge summary', tone: 'NEUTRAL', occurredAt: new Date(), createdById: user.userId, sortOrder: -1,
        },
      });
      await tx.recordEntry.create({
        data: { patientId: a.patientId, section: 'VISITS', title: `Hospital stay: ${a.ward.name}`, meta: `${iraqDateLabel(a.admittedAt)} to ${iraqDateLabel()} · ${hospital.name}`, body: a.reason, chip: `${days} day${days === 1 ? '' : 's'}`, tone: 'NEUTRAL', occurredAt: new Date(), createdById: user.userId, sortOrder: -1 },
      });
      await messagePatient(tx, a.patientId, hospital.id, user.profileId, 'You have been discharged. Your discharge summary is in your health record under Letters and documents. Please share it with your family doctor.');
    });
    await this.audit.record({ actor: user, action: 'discharge', resource: 'admission', resourceId: id, patientId: a.patientId, ip });
    return { id, status: 'DISCHARGED' };
  }
}
