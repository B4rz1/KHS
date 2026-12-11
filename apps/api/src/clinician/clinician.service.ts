import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { RecordsService } from '../records/records.service';
import { PatientsService } from '../patients/patients.service';
import type { AuthUser } from '../auth/auth.types';
import type { AddEntryDto, SessionDto } from './clinician.dto';

const IRAQ_OFFSET_MS = 3 * 3600_000;
const BREAK_GLASS_HOURS = 24;
const SLOT_MINUTES = 20;

function iraqMidnight(offsetDays = 0, from = new Date()): Date {
  const local = new Date(from.getTime() + IRAQ_OFFSET_MS);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + offsetDays) - IRAQ_OFFSET_MS);
}
function iraqWeekday(d: Date): number {
  return new Date(d.getTime() + IRAQ_OFFSET_MS).getUTCDay();
}

@Injectable()
export class ClinicianService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly records: RecordsService,
    private readonly patients: PatientsService,
  ) {}

  private async facilityIds(clinicianId: string): Promise<string[]> {
    const rows = await this.prisma.clinicianFacility.findMany({ where: { clinicianId }, select: { facilityId: true } });
    return rows.map((r) => r.facilityId);
  }

  async me(clinicianId: string) {
    const c = await this.prisma.clinician.findUnique({ where: { id: clinicianId }, include: { facilities: { include: { facility: true } } } });
    if (!c) throw new NotFoundException();
    const primary = c.facilities.find((f) => f.isPrimary)?.facility ?? c.facilities[0]?.facility;
    return { id: c.id, fullName: c.fullName, role: c.role, specialty: c.specialty, licenceNumber: c.licenceNumber, facility: primary ? { id: primary.id, name: primary.name, city: primary.city } : null };
  }

  /**
   * Care relationship: the patient has an appointment with this clinician or at one of their
   * facilities, or a conversation with one of their facilities, or a recent break-glass.
   */
  async hasCareRelationship(user: AuthUser, patientId: string): Promise<boolean> {
    const facilityIds = await this.facilityIds(user.profileId);
    const [appt, convo, glass, ed, adm] = await Promise.all([
      this.prisma.appointment.count({ where: { patientId, OR: [{ clinicianId: user.profileId }, { facilityId: { in: facilityIds } }] } }),
      this.prisma.conversation.count({ where: { patientId, facilityId: { in: facilityIds } } }),
      this.prisma.auditEvent.count({
        where: { actorId: user.userId, patientId, action: 'break-glass', createdAt: { gt: new Date(Date.now() - BREAK_GLASS_HOURS * 3600_000) } },
      }),
      // Arriving at this hospital's emergency department, or being admitted here, makes the patient this team's patient.
      this.prisma.edVisit.count({ where: { patientId, facilityId: { in: facilityIds } } }),
      this.prisma.admission.count({ where: { patientId, facilityId: { in: facilityIds } } }),
    ]);
    return appt + convo + glass + ed + adm > 0;
  }

  private async requireCare(user: AuthUser, patientId: string) {
    if (!(await this.hasCareRelationship(user, patientId))) {
      throw new ForbiddenException({ code: 'NEEDS_BREAK_GLASS', message: 'You have no care relationship with this patient. Use emergency access with a reason.' });
    }
  }

  async schedule(clinicianId: string) {
    // First working day from today that has bookings.
    for (let i = 0; i < 14; i++) {
      const day = iraqMidnight(i);
      if (iraqWeekday(day) > 4) continue;
      const next = new Date(day.getTime() + 86400_000);
      const appts = await this.prisma.appointment.findMany({
        where: { clinicianId, status: { in: ['BOOKED', 'ATTENDED'] }, slot: { start: { gte: day, lt: next } } },
        include: { slot: true, patient: true },
        orderBy: { slot: { start: 'asc' } },
      });
      if (appts.length) {
        return {
          date: day.toISOString(),
          isToday: i === 0,
          items: appts.map((a) => ({
            appointmentId: a.id, start: a.slot.start, mode: a.slot.mode, reason: a.reason,
            patient: { id: a.patient.id, fullName: a.patient.fullName, khsId: a.patient.khsId, dateOfBirth: a.patient.dateOfBirth.toISOString().slice(0, 10) },
          })),
        };
      }
    }
    return { date: iraqMidnight(0).toISOString(), isToday: true, items: [] };
  }

  /** Search by name or date of birth (d/m/yyyy). Returns minimal details only. */
  async search(q: string) {
    const term = q.trim();
    if (term.length < 2) return [];
    const m = term.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    const where = m
      ? { dateOfBirth: new Date(Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1]))) }
      : { OR: [{ fullName: { contains: term, mode: 'insensitive' as const } }, { khsId: { equals: term.toUpperCase() } }] };
    const rows = await this.prisma.patient.findMany({ where, take: 20, orderBy: { fullName: 'asc' } });
    return rows.map((p) => ({ id: p.id, fullName: p.fullName, khsId: p.khsId, dateOfBirth: p.dateOfBirth.toISOString().slice(0, 10), sex: p.sex }));
  }

  async patient(user: AuthUser, patientId: string, ip?: string) {
    await this.requireCare(user, patientId);
    await this.audit.record({ actor: user, action: 'read', resource: 'record', patientId, ip });
    const [profile, record] = await Promise.all([this.patients.profile(patientId), this.records.record(patientId)]);
    return { profile, record };
  }

  async breakGlass(user: AuthUser, patientId: string, reason: string, ip?: string) {
    const exists = await this.prisma.patient.count({ where: { id: patientId } });
    if (!exists) throw new NotFoundException();
    await this.audit.record({ actor: user, action: 'break-glass', resource: 'record', patientId, reason, ip });
    // TODO(phase 4): notify the patient that their record was opened in an emergency.
    return { grantedForHours: BREAK_GLASS_HOURS };
  }

  async addEntry(user: AuthUser, patientId: string, dto: AddEntryDto, ip?: string) {
    await this.requireCare(user, patientId);
    const me = await this.me(user.profileId);
    const today = new Date(Date.now() + IRAQ_OFFSET_MS);
    const meta = `${today.getUTCDate()}/${today.getUTCMonth() + 1}/${today.getUTCFullYear()} · ${me.facility?.name ?? ''} · ${me.fullName}`;
    const entry = await this.prisma.recordEntry.create({
      data: { patientId, section: dto.section, title: dto.title, body: dto.body ?? null, chip: dto.chip ?? null, tone: dto.tone ?? 'NEUTRAL', meta, occurredAt: new Date(), createdById: user.userId, sortOrder: -1 },
    });
    await this.audit.record({ actor: user, action: 'create', resource: 'record-entry', resourceId: entry.id, patientId, ip });
    return entry;
  }

  /** Next five working days of this clinician's slots. */
  async availability(clinicianId: string) {
    const days: Date[] = [];
    for (let i = 0; days.length < 5 && i < 14; i++) {
      const d = iraqMidnight(i);
      if (iraqWeekday(d) <= 4) days.push(d);
    }
    const end = new Date(days[days.length - 1]!.getTime() + 86400_000);
    const slots = await this.prisma.availabilitySlot.findMany({
      where: { clinicianId, start: { gte: days[0]!, lt: end } },
      orderBy: { start: 'asc' },
      select: { id: true, start: true, end: true, status: true, mode: true },
    });
    return { days: days.map((d) => d.toISOString()), slots };
  }

  async toggleSlot(clinicianId: string, slotId: string) {
    const slot = await this.prisma.availabilitySlot.findUnique({ where: { id: slotId } });
    if (!slot || slot.clinicianId !== clinicianId) throw new NotFoundException();
    if (slot.status === 'BOOKED') throw new BadRequestException('A patient has booked this time');
    return this.prisma.availabilitySlot.update({ where: { id: slotId }, data: { status: slot.status === 'OPEN' ? 'BLOCKED' : 'OPEN' } });
  }

  async addSession(clinicianId: string, dto: SessionDto) {
    const facilityIds = await this.facilityIds(clinicianId);
    if (!facilityIds[0]) throw new BadRequestException('No facility linked to your account');
    const dayStartIraq = new Date(`${dto.date}T00:00:00Z`).getTime() - IRAQ_OFFSET_MS;
    const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
    const from = toMin(dto.from);
    const to = toMin(dto.to);
    if (to <= from || to - from > 12 * 60) throw new BadRequestException('Check the start and end times');
    const rows = [];
    for (let m = from; m + SLOT_MINUTES <= to; m += SLOT_MINUTES) {
      const start = new Date(dayStartIraq + m * 60_000);
      if (start <= new Date()) continue;
      rows.push({ facilityId: facilityIds[0], clinicianId, service: 'GENERAL' as const, start, end: new Date(start.getTime() + SLOT_MINUTES * 60_000) });
    }
    const existing = await this.prisma.availabilitySlot.findMany({ where: { clinicianId, start: { in: rows.map((r) => r.start) } }, select: { start: true } });
    const taken = new Set(existing.map((e) => e.start.getTime()));
    const fresh = rows.filter((r) => !taken.has(r.start.getTime()));
    await this.prisma.availabilitySlot.createMany({ data: fresh });
    return { created: fresh.length };
  }

  async rxRequests(clinicianId: string) {
    const facilityIds = await this.facilityIds(clinicianId);
    // Requests for this clinician's prescriptions, or for patients cared for at their facilities.
    const rows = await this.prisma.prescriptionRequest.findMany({
      where: {
        OR: [
          { items: { some: { prescription: { prescriberId: clinicianId } } } },
          { patient: { appointments: { some: { facilityId: { in: facilityIds } } } } },
        ],
      },
      include: { patient: true, items: { include: { prescription: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return rows.map((r) => ({
      id: r.id, status: r.status, createdAt: r.createdAt, note: r.note, decidedAt: r.decidedAt,
      patient: { id: r.patient.id, fullName: r.patient.fullName, khsId: r.patient.khsId },
      medicines: r.items.map((i) => `${i.prescription.medicationName} × ${i.prescription.quantity}`),
    }));
  }

  async decide(user: AuthUser, id: string, decision: 'APPROVE' | 'DECLINE' | 'UNDO', ip?: string) {
    const r = await this.prisma.prescriptionRequest.findUnique({ where: { id } });
    if (!r) throw new NotFoundException();
    await this.requireCare(user, r.patientId);
    if (decision === 'UNDO') {
      if (r.decidedById !== user.profileId) throw new ForbiddenException('Only the clinician who decided can undo');
      if (r.status !== 'APPROVED' && r.status !== 'DECLINED') throw new BadRequestException('Nothing to undo');
    } else if (r.status !== 'WAITING') throw new BadRequestException('Already decided');
    const updated = await this.prisma.prescriptionRequest.update({
      where: { id },
      data: decision === 'UNDO'
        ? { status: 'WAITING', decidedAt: null, decidedById: null }
        : { status: decision === 'APPROVE' ? 'APPROVED' : 'DECLINED', decidedAt: new Date(), decidedById: user.profileId },
    });
    if (decision === 'APPROVE') {
      const items = await this.prisma.prescriptionRequestItem.findMany({ where: { requestId: id } });
      await this.prisma.prescription.updateMany({ where: { id: { in: items.map((i) => i.prescriptionId) } }, data: { lastIssuedAt: new Date() } });
    }
    await this.audit.record({ actor: user, action: 'decide', resource: 'prescription-request', resourceId: id, patientId: r.patientId, ip, reason: decision });
    return { id: updated.id, status: updated.status };
  }

  /** Facility shared inbox. */
  async inbox(clinicianId: string) {
    const facilityIds = await this.facilityIds(clinicianId);
    const convos = await this.prisma.conversation.findMany({
      where: { facilityId: { in: facilityIds } },
      include: { patient: true, facility: true, messages: { orderBy: { sentAt: 'desc' }, take: 1 } },
      orderBy: { updatedAt: 'desc' },
    });
    const unread = await this.prisma.message.groupBy({
      by: ['conversationId'],
      where: { conversation: { facilityId: { in: facilityIds } }, senderType: 'PATIENT', readAt: null },
      _count: true,
    });
    const unreadBy = new Map(unread.map((u) => [u.conversationId, u._count]));
    return convos.map((c) => ({
      id: c.id, facility: c.facility?.name ?? null,
      patient: { id: c.patient.id, fullName: c.patient.fullName, khsId: c.patient.khsId },
      unread: unreadBy.get(c.id) ?? 0,
      last: c.messages[0] ? { body: c.messages[0].body, sentAt: c.messages[0].sentAt, fromPatient: c.messages[0].senderType === 'PATIENT' } : null,
    }));
  }

  async thread(user: AuthUser, id: string) {
    const facilityIds = await this.facilityIds(user.profileId);
    const c = await this.prisma.conversation.findUnique({ where: { id }, include: { facility: true, patient: true, messages: { orderBy: { sentAt: 'asc' } } } });
    if (!c || !c.facilityId || !facilityIds.includes(c.facilityId)) throw new NotFoundException();
    await this.prisma.message.updateMany({ where: { conversationId: id, senderType: 'PATIENT', readAt: null }, data: { readAt: new Date() } });
    const staff = await this.prisma.clinician.findMany({ where: { id: { in: c.messages.map((m) => m.senderClinicianId).filter((x): x is string => !!x) } } });
    const staffName = new Map(staff.map((s) => [s.id, s.fullName]));
    return {
      id: c.id, facility: c.facility?.name, patient: { id: c.patient.id, fullName: c.patient.fullName },
      messages: c.messages.map((m) => ({ id: m.id, fromPatient: m.senderType === 'PATIENT', body: m.body, sentAt: m.sentAt, staff: m.senderClinicianId ? staffName.get(m.senderClinicianId) ?? null : null })),
    };
  }

  /** Reply in the facility's name ("Sent as Ronaki Health Centre"). */
  async reply(user: AuthUser, id: string, body: string) {
    const t = await this.thread(user, id);
    const m = await this.prisma.message.create({ data: { conversationId: id, senderType: 'FACILITY', senderClinicianId: user.profileId, body } });
    await this.prisma.conversation.update({ where: { id }, data: { updatedAt: new Date() } });
    return { id: m.id, body: m.body, sentAt: m.sentAt, sentAs: t.facility };
  }

  /** Clinician starts or continues a conversation with a patient they care for. */
  async contactPatient(user: AuthUser, patientId: string, body: string, ip?: string) {
    await this.requireCare(user, patientId);
    const facilityIds = await this.facilityIds(user.profileId);
    const facilityId = facilityIds[0]!;
    const convo =
      (await this.prisma.conversation.findFirst({ where: { patientId, facilityId } })) ??
      (await this.prisma.conversation.create({ data: { patientId, facilityId } }));
    await this.audit.record({ actor: user, action: 'message', resource: 'conversation', resourceId: convo.id, patientId, ip });
    // TODO(phase 2): SMS "New message from [facility]" through the SMS provider. Never the content.
    return this.reply(user, convo.id, body);
  }
}
