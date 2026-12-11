import { Injectable } from '@nestjs/common';
import type { Sector } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import type { AuthUser } from '../auth/auth.types';
import { ACCESS_POLICY, ALL_CAPABILITIES, ROLE_CAPABILITIES, maskKhsId } from './access.policy';

export type CareReason = 'APPOINTMENT' | 'MESSAGES' | 'EMERGENCY_DEPT' | 'ADMISSION' | 'REFERRAL';

export interface CareLink {
  facilityId: string;
  facility: string;
  city: string;
  sector: Sector;
  reason: CareReason;
  at: Date;
}

export type Dept = 'CLINIC' | 'REFERRAL' | 'LAB' | 'IMAGING' | 'PHARMACY' | 'EMERGENCY' | 'WARD' | 'VACCINATION';

export interface TimelineEvent {
  id: string;
  at: Date;
  dept: Dept;
  /** Plain-English detail, translated on the device. */
  detail: string;
  place: string | null;
  status: string;
  reference: string | null;
}

const DAY = 86400_000;

/**
 * Who may see a patient's record, and why. Every rule the app shows
 * patients and staff is enforced here.
 */
@Injectable()
export class AccessService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  /** Private hospitals and clinics may see the record (default on). */
  async privateSharing(patientId: string): Promise<boolean> {
    const c = await this.prisma.consent.findFirst({ where: { patientId, kind: 'SHARE_PRIVATE_SECTOR' }, orderBy: { createdAt: 'desc' } });
    return c ? c.granted && !c.withdrawnAt : true;
  }

  async setPrivateSharing(user: AuthUser, patientId: string, on: boolean, ip?: string) {
    await this.prisma.consent.create({ data: { patientId, kind: 'SHARE_PRIVATE_SECTOR', granted: on, policyVersion: '1.0' } });
    await this.audit.record({ actor: user, action: 'consent', resource: 'sharing', patientId, ip, reason: on ? 'private sector on' : 'private sector off' });
    return { privateSector: on };
  }

  /**
   * Facilities with a current care relationship. Scope narrows it to one
   * clinician (their own appointments) and their facilities.
   */
  async careLinks(patientId: string, scope?: { clinicianId: string; facilityIds: string[] }): Promise<CareLink[]> {
    const since = new Date(Date.now() - ACCESS_POLICY.RELATIONSHIP_DAYS * DAY);
    const inScope = scope ? { facilityId: { in: scope.facilityIds } } : {};
    const fac = { select: { id: true, name: true, city: true, sector: true } } as const;
    const [appts, convos, eds, adms, refs, sharing] = await Promise.all([
      this.prisma.appointment.findMany({
        // The patient chose, when booking, whether this visit may see their record.
        where: {
          patientId, shareRecord: true, status: { in: ['BOOKED', 'ATTENDED'] }, slot: { start: { gte: since } },
          ...(scope ? { OR: [{ clinicianId: scope.clinicianId }, { facilityId: { in: scope.facilityIds } }] } : {}),
        },
        select: { facility: fac, slot: { select: { start: true } } },
      }),
      this.prisma.conversation.findMany({ where: { patientId, facilityId: scope ? { in: scope.facilityIds } : { not: null }, updatedAt: { gte: since } }, select: { facility: fac, updatedAt: true } }),
      this.prisma.edVisit.findMany({ where: { patientId, ...inScope, arrivedAt: { gte: since } }, select: { facility: fac, arrivedAt: true } }),
      this.prisma.admission.findMany({ where: { patientId, ...inScope, OR: [{ status: 'ADMITTED' }, { admittedAt: { gte: since } }] }, select: { facility: fac, admittedAt: true } }),
      this.prisma.referral.findMany({
        where: { patientId, status: { not: 'DECLINED' }, createdAt: { gte: since }, ...(scope ? { toFacilityId: { in: scope.facilityIds } } : {}) },
        select: { toFacility: fac, createdAt: true },
      }),
      this.privateSharing(patientId),
    ]);
    const raw: CareLink[] = [];
    const push = (f: { id: string; name: string; city: string; sector: Sector } | null, reason: CareReason, at: Date) => {
      if (f) raw.push({ facilityId: f.id, facility: f.name, city: f.city, sector: f.sector, reason, at });
    };
    appts.forEach((a) => push(a.facility, 'APPOINTMENT', a.slot.start));
    convos.forEach((c) => push(c.facility, 'MESSAGES', c.updatedAt));
    eds.forEach((e) => push(e.facility, 'EMERGENCY_DEPT', e.arrivedAt));
    adms.forEach((a) => push(a.facility, 'ADMISSION', a.admittedAt));
    refs.forEach((r) => push(r.toFacility, 'REFERRAL', r.createdAt));
    // With private sharing off, a private facility needs a visit the patient chose to share.
    const allowed = sharing ? raw : raw.filter((l) => l.sector === 'PUBLIC' || l.reason === 'APPOINTMENT');
    // One row per facility and reason, newest first.
    const seen = new Map<string, CareLink>();
    for (const l of allowed.sort((a, b) => b.at.getTime() - a.at.getTime())) {
      const k = `${l.facilityId}:${l.reason}`;
      if (!seen.has(k)) seen.set(k, l);
    }
    return [...seen.values()];
  }

  async recentBreakGlass(userId: string, patientId: string): Promise<number> {
    return this.prisma.auditEvent.count({
      where: { actorId: userId, patientId, action: 'break-glass', createdAt: { gt: new Date(Date.now() - ACCESS_POLICY.BREAK_GLASS_HOURS * 3600_000) } },
    });
  }

  async hasCareRelationship(user: AuthUser, patientId: string, facilityIds: string[]): Promise<boolean> {
    if ((await this.recentBreakGlass(user.userId, patientId)) > 0) return true;
    const links = await this.careLinks(patientId, { clinicianId: user.profileId, facilityIds });
    return links.length > 0;
  }

  /** The patient's sharing page: the setting, who can see the record now and why, and emergency openings. */
  async sharing(patientId: string) {
    const since = new Date(Date.now() - 90 * DAY);
    const [privateSector, links, glass] = await Promise.all([
      this.privateSharing(patientId),
      this.careLinks(patientId),
      this.prisma.auditEvent.findMany({ where: { patientId, action: 'break-glass', createdAt: { gte: since } }, orderBy: { createdAt: 'desc' }, take: 50 }),
    ]);
    const staff = await this.staffNames(glass.map((g) => g.actorId));
    return {
      privateSector,
      policy: ACCESS_POLICY,
      links,
      emergencyAccess: glass.map((g) => {
        const s = g.actorId ? staff.get(g.actorId) : undefined;
        return { at: g.createdAt, who: s?.fullName ?? 'Clinician', facility: s?.facility ?? null, reason: g.reason };
      }),
    };
  }

  private async staffNames(userIds: (string | null)[]) {
    const ids = [...new Set(userIds.filter((x): x is string => !!x))];
    const rows = await this.prisma.clinician.findMany({
      where: { userId: { in: ids } },
      select: { userId: true, fullName: true, licenceNumber: true, role: true, facilities: { select: { facility: { select: { name: true } } }, take: 1 } },
    });
    return new Map(rows.map((c) => [c.userId, { fullName: c.fullName, licence: c.licenceNumber, role: c.role, facility: c.facilities[0]?.facility.name ?? null }]));
  }

  /** A staff member's own access: role, what it allows, and their recent record openings. */
  async staffAccess(user: AuthUser) {
    const c = await this.prisma.clinician.findUniqueOrThrow({ where: { id: user.profileId }, select: { role: true, fullName: true, licenceNumber: true } });
    const since = new Date(Date.now() - 30 * DAY);
    const events = await this.prisma.auditEvent.findMany({
      where: { actorId: user.userId, patientId: { not: null }, createdAt: { gte: since }, action: { in: ['read', 'break-glass'] } },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    const patients = await this.prisma.patient.findMany({ where: { id: { in: [...new Set(events.map((e) => e.patientId!))] } }, select: { id: true, khsId: true } });
    const khs = new Map(patients.map((p) => [p.id, p.khsId]));
    const glass = events.filter((e) => e.action === 'break-glass');
    return {
      fullName: c.fullName,
      licence: c.licenceNumber,
      role: c.role,
      capabilities: ROLE_CAPABILITIES[c.role],
      allCapabilities: ALL_CAPABILITIES,
      policy: ACCESS_POLICY,
      opened30d: new Set(events.map((e) => e.patientId)).size,
      emergency30d: glass.length,
      emergency: glass.slice(0, 20).map((g) => ({ at: g.createdAt, patient: maskKhsId(khs.get(g.patientId!) ?? ''), reason: g.reason })),
    };
  }

  /** Ministry: national access audit over the last 30 days. */
  async nationalAudit() {
    const since = new Date(Date.now() - 30 * DAY);
    const where = { actorType: 'clinician', patientId: { not: null }, createdAt: { gte: since } } as const;
    const [opens, glassCount, glass, actors, roles] = await Promise.all([
      this.prisma.auditEvent.count({ where: { ...where, action: 'read' } }),
      this.prisma.auditEvent.count({ where: { ...where, action: 'break-glass' } }),
      this.prisma.auditEvent.findMany({ where: { ...where, action: 'break-glass' }, orderBy: { createdAt: 'desc' }, take: 50 }),
      this.prisma.auditEvent.groupBy({ by: ['actorId'], where, _count: { _all: true } }),
      this.prisma.clinician.groupBy({ by: ['role'], where: { user: { status: 'ACTIVE' } }, _count: { _all: true } }),
    ]);
    const staff = await this.staffNames([...glass.map((g) => g.actorId), ...actors.map((a) => a.actorId)]);
    const patients = await this.prisma.patient.findMany({ where: { id: { in: [...new Set(glass.map((g) => g.patientId!))] } }, select: { id: true, khsId: true } });
    const khs = new Map(patients.map((p) => [p.id, p.khsId]));
    const byFacility = new Map<string, number>();
    for (const a of actors) {
      const f = (a.actorId && staff.get(a.actorId)?.facility) || 'Other';
      byFacility.set(f, (byFacility.get(f) ?? 0) + a._count._all);
    }
    return {
      days: 30,
      policy: ACCESS_POLICY,
      totals: { recordOpens: opens, emergencyAccess: glassCount, activeStaff: actors.length },
      roles: roles.map((r) => ({ role: r.role, count: r._count._all, capabilities: ROLE_CAPABILITIES[r.role] })).sort((a, b) => b.count - a.count),
      allCapabilities: ALL_CAPABILITIES,
      matrix: Object.entries(ROLE_CAPABILITIES).map(([role, caps]) => ({ role, capabilities: caps })),
      topFacilities: [...byFacility.entries()].map(([facility, events]) => ({ facility, events })).sort((a, b) => b.events - a.events).slice(0, 8),
      emergency: glass.map((g) => {
        const s = g.actorId ? staff.get(g.actorId) : undefined;
        return { at: g.createdAt, who: s?.fullName ?? 'Clinician', licence: s?.licence ?? null, facility: s?.facility ?? null, patient: maskKhsId(khs.get(g.patientId!) ?? ''), reason: g.reason };
      }),
    };
  }

  /** Everything that happened to a patient across departments, newest first. */
  async timeline(patientId: string): Promise<TimelineEvent[]> {
    const name = { select: { name: true } } as const;
    const [appts, refs, labs, imgs, rxs, eds, adms, vax] = await Promise.all([
      this.prisma.appointment.findMany({ where: { patientId }, select: { id: true, status: true, service: true, reason: true, slot: { select: { start: true } }, facility: name, clinician: { select: { fullName: true } } }, take: 60, orderBy: { createdAt: 'desc' } }),
      this.prisma.referral.findMany({ where: { patientId }, select: { id: true, reference: true, specialty: true, status: true, createdAt: true, decidedAt: true, toFacility: name }, take: 40, orderBy: { createdAt: 'desc' } }),
      this.prisma.labOrder.findMany({ where: { patientId }, select: { id: true, reference: true, tests: true, status: true, createdAt: true, sampleTakenAt: true, resultedAt: true, lab: name }, take: 40, orderBy: { createdAt: 'desc' } }),
      this.prisma.imagingOrder.findMany({ where: { patientId }, select: { id: true, reference: true, modality: true, bodyPart: true, status: true, createdAt: true, scheduledAt: true, performedAt: true, reportedAt: true, centre: name }, take: 40, orderBy: { createdAt: 'desc' } }),
      this.prisma.prescriptionRequest.findMany({ where: { patientId }, select: { id: true, status: true, createdAt: true, decidedAt: true, readyAt: true, collectedAt: true, pharmacy: name, items: { select: { prescription: { select: { medicationName: true } } } } }, take: 40, orderBy: { createdAt: 'desc' } }),
      this.prisma.edVisit.findMany({ where: { patientId }, select: { id: true, reference: true, complaint: true, status: true, arrivedAt: true, facility: name }, take: 20, orderBy: { arrivedAt: 'desc' } }),
      this.prisma.admission.findMany({ where: { patientId }, select: { id: true, reference: true, status: true, admittedAt: true, dischargedAt: true, facility: name, ward: name }, take: 20, orderBy: { admittedAt: 'desc' } }),
      this.prisma.immunisation.findMany({ where: { patientId }, select: { id: true, vaccine: true, dose: true, givenAt: true, facility: name }, take: 60, orderBy: { givenAt: 'desc' } }),
    ]);
    const ev: TimelineEvent[] = [];
    for (const a of appts) ev.push({ id: a.id, at: a.slot.start, dept: 'CLINIC', detail: a.clinician?.fullName ?? a.reason ?? '', place: a.facility.name, status: a.status, reference: null });
    for (const r of refs) ev.push({ id: r.id, at: r.decidedAt ?? r.createdAt, dept: 'REFERRAL', detail: r.specialty, place: r.toFacility.name, status: r.status, reference: r.reference });
    for (const l of labs) ev.push({ id: l.id, at: l.resultedAt ?? l.sampleTakenAt ?? l.createdAt, dept: 'LAB', detail: l.tests.join(', '), place: l.lab.name, status: l.status, reference: l.reference });
    for (const i of imgs) ev.push({ id: i.id, at: i.reportedAt ?? i.performedAt ?? i.scheduledAt ?? i.createdAt, dept: 'IMAGING', detail: `${i.modality} · ${i.bodyPart}`, place: i.centre.name, status: i.status, reference: i.reference });
    for (const p of rxs) ev.push({ id: p.id, at: p.collectedAt ?? p.readyAt ?? p.decidedAt ?? p.createdAt, dept: 'PHARMACY', detail: p.items.map((x) => x.prescription.medicationName).join(', '), place: p.pharmacy?.name ?? null, status: p.status, reference: null });
    for (const e of eds) ev.push({ id: e.id, at: e.arrivedAt, dept: 'EMERGENCY', detail: e.complaint, place: e.facility.name, status: e.status, reference: e.reference });
    for (const a of adms) ev.push({ id: a.id, at: a.dischargedAt ?? a.admittedAt, dept: 'WARD', detail: a.ward.name, place: a.facility.name, status: a.status, reference: a.reference });
    for (const v of vax) ev.push({ id: v.id, at: v.givenAt, dept: 'VACCINATION', detail: v.vaccine, place: v.facility?.name ?? null, status: `DOSE_${v.dose}`, reference: null });
    return ev.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, 200);
  }
}
