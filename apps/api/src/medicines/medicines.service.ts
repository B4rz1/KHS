import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Medicine, MedicineBatch } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { StaffService } from '../staff/staff.service';
import type { AuthUser } from '../auth/auth.types';
import type { AdjustStockDto, ReceiveStockDto } from './medicines.dto';

export function medicineView(m: Medicine) {
  return {
    id: m.id, registrationNo: m.registrationNo, genericName: m.genericName, brandName: m.brandName, form: m.form, strength: m.strength, manufacturer: m.manufacturer, country: m.country,
    atcCode: m.atcCode, officialPriceIQD: m.officialPriceIQD, controlled: m.controlled, essential: m.essential, status: m.status, statusNote: m.statusNote,
  };
}

const DAY = 86400_000;

/** National medicine register (Kurdistan Medical Control Agency) and pharmacy stock. */
@Injectable()
export class MedicinesService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService, private readonly staff: StaffService) {}

  async search(q: string) {
    const term = q.trim();
    const rows = await this.prisma.medicine.findMany({
      where: term ? { OR: [{ genericName: { contains: term, mode: 'insensitive' } }, { brandName: { contains: term, mode: 'insensitive' } }, { registrationNo: term.toUpperCase() }] } : {},
      orderBy: [{ genericName: 'asc' }, { strength: 'asc' }],
      take: 60,
    });
    return rows.map(medicineView);
  }

  /**
   * Check a pack: is it registered, is this batch known, recalled or expired?
   * Anyone signed in can check, so patients can protect themselves from counterfeit medicine.
   */
  async verify(registrationNo: string, batchNo?: string) {
    const reg = registrationNo.trim().toUpperCase();
    const m = await this.prisma.medicine.findUnique({ where: { registrationNo: reg }, include: { batches: true } });
    if (!m) return { verdict: 'NOT_REGISTERED' as const, message: 'This registration number is not in the Kurdistan medicine register. Do not use this medicine. Report it to the Ministry of Health.' };
    const base = { medicine: medicineView(m) };
    if (m.status === 'RECALLED') return { ...base, verdict: 'RECALLED' as const, message: `This medicine has been recalled. ${m.statusNote ?? ''}`.trim() };
    if (m.status === 'SUSPENDED') return { ...base, verdict: 'SUSPENDED' as const, message: `Sale of this medicine is suspended. ${m.statusNote ?? ''}`.trim() };
    if (!batchNo?.trim()) return { ...base, verdict: 'REGISTERED' as const, message: 'This medicine is registered. Enter the batch number from the pack to check the batch too.' };
    const b = m.batches.find((x) => x.batchNo.toUpperCase() === batchNo.trim().toUpperCase());
    if (!b) return { ...base, verdict: 'UNKNOWN_BATCH' as const, message: 'The medicine is registered, but this batch was not released in the Kurdistan Region. It may be smuggled or counterfeit. Do not use it and ask the pharmacist.' };
    return { ...base, batch: batchView(b), ...batchVerdict(b) };
  }

  // ---------- Pharmacy stock ----------

  async stock(clinicianId: string, filter: string, q: string) {
    const { primary } = await this.staff.profile(clinicianId);
    if (!primary) return { items: [], counts: { all: 0, low: 0, expiring: 0, recalled: 0 } };
    const rows = await this.prisma.stockItem.findMany({ where: { facilityId: primary.id }, include: { medicine: { include: { batches: true } } }, orderBy: [{ medicine: { genericName: 'asc' } }, { expiresOn: 'asc' }] });
    const soon = Date.now() + 90 * DAY;
    const items = rows.map((r) => {
      const batch = r.medicine.batches.find((b) => b.batchNo === r.batchNo);
      const recalled = r.medicine.status === 'RECALLED' || batch?.status === 'RECALLED';
      return {
        id: r.id, batchNo: r.batchNo, expiresOn: r.expiresOn.toISOString().slice(0, 10), quantity: r.quantity, reorderLevel: r.reorderLevel, medicine: medicineView(r.medicine),
        low: r.quantity <= r.reorderLevel, expired: r.expiresOn.getTime() < Date.now(), expiring: r.expiresOn.getTime() < soon, recalled,
      };
    });
    const term = q.trim().toLowerCase();
    const shown = items.filter((i) => (filter === 'low' ? i.low : filter === 'expiring' ? i.expiring : filter === 'recalled' ? i.recalled : true) && (!term || `${i.medicine.genericName} ${i.medicine.brandName} ${i.batchNo}`.toLowerCase().includes(term)));
    return { items: shown, counts: { all: items.length, low: items.filter((i) => i.low).length, expiring: items.filter((i) => i.expiring).length, recalled: items.filter((i) => i.recalled).length } };
  }

  /** Receive stock: only registered medicines and batches that passed quality control and are not recalled or expired. */
  async receive(user: AuthUser, dto: ReceiveStockDto, ip?: string) {
    const { primary } = await this.staff.profile(user.profileId);
    if (!primary) throw new BadRequestException('Your account is not linked to a pharmacy');
    const m = await this.prisma.medicine.findUnique({ where: { id: dto.medicineId }, include: { batches: true } });
    if (!m) throw new NotFoundException('Medicine not found');
    if (m.status !== 'REGISTERED') throw new BadRequestException(`This medicine is ${m.status.toLowerCase()} and cannot be stocked.`);
    const b = m.batches.find((x) => x.batchNo.toUpperCase() === dto.batchNo.trim().toUpperCase());
    if (!b) throw new BadRequestException('This batch was not released in the Kurdistan Region. Do not accept it. Report the supplier to the Ministry of Health.');
    const v = batchVerdict(b);
    if (v.verdict !== 'OK') throw new BadRequestException(v.message);
    const item = await this.prisma.stockItem.upsert({
      where: { facilityId_medicineId_batchNo: { facilityId: primary.id, medicineId: m.id, batchNo: b.batchNo } },
      update: { quantity: { increment: dto.quantity } },
      create: { facilityId: primary.id, medicineId: m.id, batchNo: b.batchNo, expiresOn: b.expiresOn, quantity: dto.quantity },
    });
    await this.audit.record({ actor: user, action: 'stock', resource: 'stock-item', resourceId: item.id, ip });
    return { id: item.id, quantity: item.quantity };
  }

  async adjust(user: AuthUser, id: string, dto: AdjustStockDto, ip?: string) {
    const { primary } = await this.staff.profile(user.profileId);
    const item = await this.prisma.stockItem.findUnique({ where: { id } });
    if (!item || item.facilityId !== primary?.id) throw new NotFoundException();
    if (item.quantity + dto.change < 0) throw new BadRequestException('Stock cannot go below zero');
    const updated = await this.prisma.stockItem.update({ where: { id }, data: { quantity: { increment: dto.change } } });
    await this.audit.record({ actor: user, action: 'stock', resource: 'stock-item', resourceId: id, ip });
    return { id, quantity: updated.quantity, reason: dto.reason };
  }
}

export function batchView(b: MedicineBatch) {
  return { batchNo: b.batchNo, expiresOn: b.expiresOn.toISOString().slice(0, 10), qcPassed: b.qcPassed, status: b.status, note: b.note };
}

export function batchVerdict(b: MedicineBatch): { verdict: 'OK' | 'RECALLED' | 'EXPIRED' | 'QC_FAILED'; message: string } {
  if (b.status === 'RECALLED') return { verdict: 'RECALLED', message: `This batch has been recalled. ${b.note ?? ''} Do not use it; return it to the pharmacy.`.replace(/\s+/g, ' ').trim() };
  if (!b.qcPassed) return { verdict: 'QC_FAILED', message: 'This batch failed quality control. Do not use it.' };
  if (b.expiresOn.getTime() < Date.now()) return { verdict: 'EXPIRED', message: 'This batch has expired. Do not use it.' };
  return { verdict: 'OK', message: 'Genuine: this medicine and batch are registered, passed quality control and are in date.' };
}
