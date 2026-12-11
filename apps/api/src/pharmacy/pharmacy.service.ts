import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { StaffService } from '../staff/staff.service';
import type { AuthUser } from '../auth/auth.types';

const STATUS: Record<string, ('APPROVED' | 'READY' | 'COLLECTED')[]> = { todo: ['APPROVED'], ready: ['READY'], collected: ['COLLECTED'] };

/** Pharmacy portal: prepare approved electronic prescriptions and hand them over. */
@Injectable()
export class PharmacyService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService, private readonly staff: StaffService) {}

  async summary(clinicianId: string) {
    const { facilityIds, primary } = await this.staff.profile(clinicianId);
    const counts = await this.prisma.prescriptionRequest.groupBy({ by: ['status'], where: { pharmacyId: { in: facilityIds } }, _count: true });
    const n = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;
    return { pharmacy: primary ? { id: primary.id, name: primary.name, city: primary.city, address: primary.address } : null, todo: n('APPROVED'), ready: n('READY'), collected: n('COLLECTED') };
  }

  async list(clinicianId: string, status: string, q: string) {
    const { facilityIds } = await this.staff.profile(clinicianId);
    const term = q.trim();
    const where: Prisma.PrescriptionRequestWhereInput = {
      pharmacyId: { in: facilityIds },
      status: { in: STATUS[status] ?? STATUS.todo! },
      ...(term ? { patient: { OR: [{ fullName: { contains: term, mode: 'insensitive' } }, { khsId: term.toUpperCase() }] } } : {}),
    };
    const rows = await this.prisma.prescriptionRequest.findMany({
      where,
      include: { patient: true, decidedBy: true, items: { include: { prescription: { include: { prescriber: true } } } } },
      orderBy: { updatedAt: status === 'todo' ? 'asc' : 'desc' },
      take: 100,
    });
    return rows.map((r) => ({
      id: r.id,
      status: r.status,
      source: r.source,
      createdAt: r.createdAt,
      approvedAt: r.decidedAt,
      readyAt: r.readyAt,
      collectedAt: r.collectedAt,
      prescriber: r.decidedBy?.fullName ?? r.items[0]?.prescription.prescriber?.fullName ?? null,
      patient: { id: r.patient.id, fullName: r.patient.fullName, khsId: r.patient.khsId, dateOfBirth: r.patient.dateOfBirth.toISOString().slice(0, 10), phone: r.patient.phone },
      items: r.items.map((i) => ({ name: i.prescription.medicationName, dose: i.prescription.dose, quantity: i.prescription.quantity, instructions: i.prescription.instructions })),
    }));
  }

  async advance(user: AuthUser, id: string, to: 'READY' | 'COLLECTED', ip?: string) {
    const { facilityIds } = await this.staff.profile(user.profileId);
    const r = await this.prisma.prescriptionRequest.findUnique({ where: { id }, include: { pharmacy: true } });
    if (!r || !r.pharmacyId || !facilityIds.includes(r.pharmacyId)) throw new NotFoundException();
    const from = to === 'READY' ? 'APPROVED' : 'READY';
    if (r.status !== from) throw new BadRequestException(`This prescription is not ${from === 'APPROVED' ? 'waiting to be prepared' : 'ready to collect'}`);
    const updated = await this.prisma.prescriptionRequest.update({
      where: { id },
      data: to === 'READY' ? { status: 'READY', readyAt: new Date(), dispensedById: user.profileId } : { status: 'COLLECTED', collectedAt: new Date(), dispensedById: user.profileId },
    });
    if (to === 'READY') {
      // Tell the patient, from the pharmacy, in the same conversation they already use.
      const convo =
        (await this.prisma.conversation.findFirst({ where: { patientId: r.patientId, facilityId: r.pharmacyId } })) ??
        (await this.prisma.conversation.create({ data: { patientId: r.patientId, facilityId: r.pharmacyId } }));
      await this.prisma.message.create({ data: { conversationId: convo.id, senderType: 'FACILITY', senderClinicianId: user.profileId, body: 'Your medicines are ready to collect. Please bring your KHS ID.' } });
      await this.prisma.conversation.update({ where: { id: convo.id }, data: { updatedAt: new Date() } });
    }
    await this.audit.record({ actor: user, action: to === 'READY' ? 'dispense' : 'hand-over', resource: 'prescription-request', resourceId: id, patientId: r.patientId, ip });
    return { id: updated.id, status: updated.status };
  }
}
