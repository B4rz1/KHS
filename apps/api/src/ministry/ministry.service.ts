import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { FacilityKind, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { hashPassword, newTotpSecret, tempPassword } from '../auth/crypto.util';
import { medicineView } from '../medicines/medicines.service';
import type { MedicineDto, BatchDto, MedicineStatusDto } from '../medicines/medicines.dto';
import type { AuthUser } from '../auth/auth.types';
import { GOVERNORATES, type FacilityDto, type StaffDto } from './ministry.dto';

const DAY = 86400_000;

/** Ministry of Health: national overview and the registers of facilities, staff and medicines. */
@Injectable()
export class MinistryService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  async overview(governorate?: string) {
    const g = governorate && (GOVERNORATES as readonly string[]).includes(governorate) ? governorate : undefined;
    const fac: Prisma.FacilityWhereInput = g ? { governorate: g } : {};
    const inFac = g ? { facility: { governorate: g } } : {};
    const since30 = new Date(Date.now() - 30 * DAY);
    const [facilities, beds, occupied, edWaiting, edTreating, admitted, referralsOpen, labPending, imagingPending, rxIssued, rxCollected, patients, notes, medicines, recalledBatches, stock] = await Promise.all([
      this.prisma.facility.groupBy({ by: ['kind', 'sector', 'governorate'], where: { ...fac, active: true }, _count: true, _sum: { bedCount: true } }),
      this.prisma.bed.count({ where: { ward: inFac } }),
      this.prisma.admission.count({ where: { ...inFac, status: 'ADMITTED', bedId: { not: null } } }),
      this.prisma.edVisit.findMany({ where: { ...inFac, status: 'WAITING' }, select: { facility: { select: { governorate: true } } } }),
      this.prisma.edVisit.count({ where: { ...inFac, status: 'IN_TREATMENT' } }),
      this.prisma.admission.findMany({ where: { ...inFac, status: 'ADMITTED' }, select: { facility: { select: { governorate: true } } } }),
      this.prisma.referral.count({ where: { status: 'SENT', ...(g ? { toFacility: { governorate: g } } : {}) } }),
      this.prisma.labOrder.count({ where: { status: { in: ['ORDERED', 'SAMPLE_TAKEN'] }, ...(g ? { lab: { governorate: g } } : {}) } }),
      this.prisma.imagingOrder.count({ where: { status: { in: ['ORDERED', 'SCHEDULED', 'PERFORMED'] }, ...(g ? { centre: { governorate: g } } : {}) } }),
      this.prisma.prescriptionRequest.count({ where: { createdAt: { gt: since30 }, ...(g ? { pharmacy: { governorate: g } } : {}) } }),
      this.prisma.prescriptionRequest.count({ where: { collectedAt: { gt: since30 }, ...(g ? { pharmacy: { governorate: g } } : {}) } }),
      this.prisma.patient.count({ where: g ? { governorate: g } : {} }),
      this.prisma.diseaseNotification.groupBy({ by: ['disease', 'governorate'], where: { createdAt: { gt: since30 }, ...(g ? { governorate: g } : {}) }, _count: true }),
      this.prisma.medicine.groupBy({ by: ['status'], _count: true }),
      this.prisma.medicineBatch.count({ where: { status: 'RECALLED' } }),
      this.prisma.stockItem.findMany({ where: inFac, select: { quantity: true, reorderLevel: true, expiresOn: true } }),
    ]);
    const sum = (f: (r: (typeof facilities)[number]) => boolean) => facilities.filter(f).reduce((a, r) => a + r._count, 0);
    const byDisease = new Map<string, number>();
    for (const n of notes) byDisease.set(n.disease, (byDisease.get(n.disease) ?? 0) + n._count);
    const bedRows = await this.prisma.bed.findMany({ where: { ward: inFac }, select: { ward: { select: { facility: { select: { governorate: true } } } } } });
    return {
      governorate: g ?? null,
      facilities: {
        total: sum(() => true), publicHospitals: sum((r) => r.kind === 'HOSPITAL' && r.sector === 'PUBLIC'), privateHospitals: sum((r) => r.kind === 'HOSPITAL' && r.sector === 'PRIVATE'),
        healthCentres: sum((r) => r.kind === 'HEALTH_CENTRE'), clinics: sum((r) => r.kind === 'CLINIC'), pharmacies: sum((r) => r.kind === 'PHARMACY'),
        publicPharmacies: sum((r) => r.kind === 'PHARMACY' && r.sector === 'PUBLIC'), labs: sum((r) => r.kind === 'LAB'), imaging: sum((r) => r.kind === 'IMAGING'),
      },
      beds: { total: beds, occupied, free: beds - occupied, occupancy: beds ? Math.round((occupied / beds) * 100) : 0, licensed: facilities.reduce((a, r) => a + (r._sum.bedCount ?? 0), 0) },
      emergency: { waiting: edWaiting.length, inTreatment: edTreating },
      admitted: admitted.length,
      waiting: { referrals: referralsOpen, lab: labPending, imaging: imagingPending },
      prescriptions: { issued30: rxIssued, collected30: rxCollected },
      patients,
      diseases: [...byDisease.entries()].map(([disease, count]) => ({ disease, count })).sort((a, b) => b.count - a.count),
      medicines: { registered: medicines.find((m) => m.status === 'REGISTERED')?._count ?? 0, suspended: medicines.find((m) => m.status === 'SUSPENDED')?._count ?? 0, recalled: medicines.find((m) => m.status === 'RECALLED')?._count ?? 0, recalledBatches },
      stock: { low: stock.filter((s) => s.quantity <= s.reorderLevel).length, expiring: stock.filter((s) => s.expiresOn.getTime() < Date.now() + 90 * DAY).length },
      byGovernorate: GOVERNORATES.map((gov) => ({
        governorate: gov,
        hospitals: sum((r) => r.governorate === gov && r.kind === 'HOSPITAL'),
        facilities: sum((r) => r.governorate === gov),
        beds: bedRows.filter((b) => b.ward.facility.governorate === gov).length,
        licensedBeds: facilities.filter((r) => r.governorate === gov).reduce((a, r) => a + (r._sum.bedCount ?? 0), 0),
        pharmacies: sum((r) => r.governorate === gov && r.kind === 'PHARMACY'),
        admitted: admitted.filter((a) => a.facility.governorate === gov).length,
        edWaiting: edWaiting.filter((e) => e.facility.governorate === gov).length,
        notifications: notes.filter((n) => n.governorate === gov).reduce((a, n) => a + n._count, 0),
      })),
    };
  }

  // ---------- Facilities ----------

  async facilities(q: { governorate?: string; kind?: string; sector?: string; q?: string }) {
    const where: Prisma.FacilityWhereInput = {};
    if (q.governorate) where.governorate = q.governorate;
    if (q.kind) where.kind = q.kind as FacilityKind;
    if (q.sector === 'PUBLIC' || q.sector === 'PRIVATE') where.sector = q.sector;
    if (q.q?.trim()) where.OR = [{ name: { contains: q.q.trim(), mode: 'insensitive' } }, { city: { contains: q.q.trim(), mode: 'insensitive' } }, { licenceNumber: q.q.trim().toUpperCase() }];
    const rows = await this.prisma.facility.findMany({ where, include: { _count: { select: { clinicians: true } } }, orderBy: [{ governorate: 'asc' }, { name: 'asc' }], take: 300 });
    return rows.map((f) => ({ id: f.id, name: f.name, kind: f.kind, typeLabel: f.typeLabel, sector: f.sector, governorate: f.governorate, city: f.city, address: f.address, phone: f.phone, licenceNumber: f.licenceNumber, bedCount: f.bedCount, active: f.active, staff: f._count.clinicians }));
  }

  async createFacility(user: AuthUser, dto: FacilityDto, ip?: string) {
    const base = dto.name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'facility';
    const slug = `${base}-${Date.now().toString(36)}`;
    const f = await this.prisma.facility.create({
      data: { slug, name: dto.name.trim(), kind: dto.kind, typeLabel: dto.typeLabel.trim(), sector: dto.sector, governorate: dto.governorate, city: dto.city.trim(), address: dto.address?.trim() || null, phone: dto.phone?.trim() || null, licenceNumber: dto.licenceNumber?.trim().toUpperCase() || null, bedCount: dto.bedCount ?? null },
    });
    await this.audit.record({ actor: user, action: 'register', resource: 'facility', resourceId: f.id, ip });
    return { id: f.id };
  }

  async setFacilityActive(user: AuthUser, id: string, active: boolean, ip?: string) {
    await this.prisma.facility.update({ where: { id }, data: { active } });
    await this.audit.record({ actor: user, action: 'update', resource: 'facility', resourceId: id, ip });
    return { id, active };
  }

  // ---------- Staff ----------

  async staff(q: string, facilityId?: string) {
    const term = q.trim();
    const rows = await this.prisma.clinician.findMany({
      where: { ...(facilityId ? { facilities: { some: { facilityId } } } : {}), ...(term ? { OR: [{ fullName: { contains: term, mode: 'insensitive' } }, { licenceNumber: { contains: term.toUpperCase() } }] } : {}) },
      include: { user: true, facilities: { include: { facility: true } } },
      orderBy: { fullName: 'asc' },
      take: 200,
    });
    return rows.map((c) => ({ id: c.id, fullName: c.fullName, licenceNumber: c.licenceNumber, role: c.role, specialty: c.specialty, active: c.user.status === 'ACTIVE', lastLoginAt: c.user.lastLoginAt, facilities: c.facilities.map((f) => f.facility.name) }));
  }

  /** Create a staff account. The one-time password and authenticator key are shown once and never stored in readable form. */
  async createStaff(user: AuthUser, dto: StaffDto, ip?: string) {
    const licence = dto.licenceNumber.trim().toUpperCase();
    if (await this.prisma.clinician.findUnique({ where: { licenceNumber: licence } })) throw new ConflictException('A staff account with this licence number already exists');
    const facility = await this.prisma.facility.findUnique({ where: { id: dto.facilityId } });
    if (!facility) throw new BadRequestException('Choose a facility');
    const password = tempPassword();
    const totpSecret = newTotpSecret();
    const c = await this.prisma.$transaction(async (tx) => {
      const u = await tx.user.create({ data: { accountType: 'CLINICIAN', passwordHash: hashPassword(password), totpSecret, phone: dto.phone?.replace(/\s+/g, '') || null } });
      return tx.clinician.create({ data: { userId: u.id, fullName: dto.fullName.trim(), licenceNumber: licence, role: dto.role, specialty: dto.specialty?.trim() || null, facilities: { create: { facilityId: facility.id, isPrimary: true } } } });
    });
    await this.audit.record({ actor: user, action: 'create-staff', resource: 'clinician', resourceId: c.id, ip });
    return {
      id: c.id, licenceNumber: licence, password, totpSecret,
      otpauthUrl: `otpauth://totp/KHS:${encodeURIComponent(licence)}?secret=${totpSecret}&issuer=KHS&digits=6&period=30`,
    };
  }

  async setStaffActive(user: AuthUser, id: string, active: boolean, ip?: string) {
    const c = await this.prisma.clinician.findUnique({ where: { id } });
    if (!c) throw new NotFoundException();
    if (c.id === user.profileId && !active) throw new BadRequestException('You cannot lock your own account');
    await this.prisma.user.update({ where: { id: c.userId }, data: { status: active ? 'ACTIVE' : 'LOCKED' } });
    if (!active) await this.prisma.refreshToken.updateMany({ where: { userId: c.userId, revokedAt: null }, data: { revokedAt: new Date() } });
    await this.audit.record({ actor: user, action: 'update', resource: 'clinician', resourceId: id, ip });
    return { id, active };
  }

  // ---------- Medicines ----------

  async medicines(q: string, status?: string) {
    const term = q.trim();
    const rows = await this.prisma.medicine.findMany({
      where: { ...(status ? { status: status as 'REGISTERED' } : {}), ...(term ? { OR: [{ genericName: { contains: term, mode: 'insensitive' } }, { brandName: { contains: term, mode: 'insensitive' } }, { registrationNo: { contains: term.toUpperCase() } }] } : {}) },
      include: { batches: { orderBy: { expiresOn: 'desc' } }, _count: { select: { stock: true } } },
      orderBy: [{ genericName: 'asc' }],
      take: 200,
    });
    return rows.map((m) => ({ ...medicineView(m), pharmaciesStocking: m._count.stock, batches: m.batches.map((b) => ({ id: b.id, batchNo: b.batchNo, expiresOn: b.expiresOn.toISOString().slice(0, 10), qcPassed: b.qcPassed, status: b.status, note: b.note })) }));
  }

  async createMedicine(user: AuthUser, dto: MedicineDto, ip?: string) {
    const reg = dto.registrationNo.trim().toUpperCase();
    if (await this.prisma.medicine.findUnique({ where: { registrationNo: reg } })) throw new ConflictException('This registration number is already used');
    const m = await this.prisma.medicine.create({ data: { ...dto, registrationNo: reg, controlled: !!dto.controlled, essential: !!dto.essential } });
    await this.audit.record({ actor: user, action: 'register', resource: 'medicine', resourceId: m.id, ip });
    return { id: m.id };
  }

  async addBatch(user: AuthUser, medicineId: string, dto: BatchDto, ip?: string) {
    const batchNo = dto.batchNo.trim().toUpperCase();
    if (await this.prisma.medicineBatch.findFirst({ where: { medicineId, batchNo } })) throw new ConflictException('This batch is already registered');
    const b = await this.prisma.medicineBatch.create({ data: { medicineId, batchNo, expiresOn: new Date(dto.expiresOn), qcPassed: dto.qcPassed ?? true } });
    await this.audit.record({ actor: user, action: 'register', resource: 'medicine-batch', resourceId: b.id, ip });
    return { id: b.id };
  }

  /** Recall or suspend a medicine, or recall one batch. Pharmacies see it at once in their stock, and patients' medicine checks fail. */
  async setMedicineStatus(user: AuthUser, id: string, dto: MedicineStatusDto, ip?: string) {
    const m = await this.prisma.medicine.findUnique({ where: { id } });
    if (!m) throw new NotFoundException();
    if (dto.batchNo) {
      const r = await this.prisma.medicineBatch.updateMany({ where: { medicineId: id, batchNo: dto.batchNo.trim().toUpperCase() }, data: { status: dto.status, note: dto.note.trim() } });
      if (!r.count) throw new NotFoundException('Batch not found');
    } else {
      await this.prisma.medicine.update({ where: { id }, data: { status: dto.status, statusNote: dto.note.trim() } });
    }
    const affected = await this.prisma.stockItem.count({ where: { medicineId: id, quantity: { gt: 0 }, ...(dto.batchNo ? { batchNo: dto.batchNo.trim().toUpperCase() } : {}) } });
    await this.audit.record({ actor: user, action: 'recall', resource: 'medicine', resourceId: id, ip });
    return { id, status: dto.status, pharmaciesAffected: affected };
  }

  // ---------- Disease surveillance ----------

  async notifications(user: AuthUser, disease?: string, governorate?: string) {
    const rows = await this.prisma.diseaseNotification.findMany({
      where: { ...(disease ? { disease } : {}), ...(governorate ? { governorate } : {}) },
      include: { patient: true, facility: true, reportedBy: true },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    await this.audit.record({ actor: user, action: 'read', resource: 'disease-notifications' });
    return rows.map((n) => ({
      id: n.id, reference: n.reference, disease: n.disease, certainty: n.certainty, governorate: n.governorate, onsetDate: n.onsetDate?.toISOString().slice(0, 10) ?? null, notes: n.notes, createdAt: n.createdAt,
      facility: n.facility.name, reportedBy: n.reportedBy.fullName,
      patient: { fullName: n.patient.fullName, khsId: n.patient.khsId, sex: n.patient.sex, age: Math.floor((Date.now() - n.patient.dateOfBirth.getTime()) / (365.25 * DAY)), city: n.patient.city, phone: n.patient.phone },
    }));
  }

  /** Weekly counts for the last 12 weeks: disease reports, emergency arrivals, admissions and prescriptions. */
  async trends(governorate?: string) {
    const weeks = 12;
    const start = new Date(Date.now() - weeks * 7 * DAY);
    const fac = governorate ? { facility: { governorate } } : {};
    const [dis, ed, adm, rx] = await Promise.all([
      this.prisma.diseaseNotification.findMany({ where: { createdAt: { gte: start }, ...(governorate ? { governorate } : {}) }, select: { createdAt: true } }),
      this.prisma.edVisit.findMany({ where: { arrivedAt: { gte: start }, ...fac }, select: { arrivedAt: true } }),
      this.prisma.admission.findMany({ where: { admittedAt: { gte: start }, ...fac }, select: { admittedAt: true } }),
      this.prisma.prescriptionRequest.findMany({ where: { createdAt: { gte: start } }, select: { createdAt: true } }),
    ]);
    const bucket = (dates: Date[]) => {
      const out = Array.from({ length: weeks }, (_, i) => ({ weekStart: new Date(start.getTime() + i * 7 * DAY).toISOString().slice(0, 10), count: 0 }));
      for (const d of dates) { const i = Math.floor((d.getTime() - start.getTime()) / (7 * DAY)); if (i >= 0 && i < weeks) out[i]!.count++; }
      return out;
    };
    return { diseases: bucket(dis.map((x) => x.createdAt)), emergency: bucket(ed.map((x) => x.arrivedAt)), admissions: bucket(adm.map((x) => x.admittedAt)), prescriptions: bucket(rx.map((x) => x.createdAt)) };
  }
}
