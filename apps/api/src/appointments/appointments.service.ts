import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PaymentsService } from '../subscription/payments.service';
import { SERVICE_LABEL } from '../common/format';
import { toFacilityDto } from '../facilities/facilities.controller';
import type { BookAppointmentDto } from './appointments.dto';

const INCLUDE = { slot: true, facility: true, clinician: { select: { fullName: true, specialty: true } }, payment: true } as const;

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly payments: PaymentsService,
  ) {}

  private dto(a: Awaited<ReturnType<typeof this.findOne>>) {
    return {
      id: a.id,
      status: a.status,
      start: a.slot.start.toISOString(),
      end: a.slot.end.toISOString(),
      service: SERVICE_LABEL[a.service] ?? a.service,
      serviceCode: a.service,
      mode: a.slot.mode,
      reason: a.reason,
      clinician: a.clinician ? (a.clinician.specialty && a.service === 'SPECIALIST' ? `${a.clinician.fullName}, ${a.clinician.specialty.toLowerCase()}` : a.clinician.fullName) : null,
      facility: toFacilityDto(a.facility),
      paymentMethod: a.paymentMethod,
      paid: a.payment?.status === 'PAID',
      feeIQD: a.slot.feeIQD,
    };
  }

  private async findOne(id: string) {
    const a = await this.prisma.appointment.findUnique({ where: { id }, include: INCLUDE });
    if (!a) throw new NotFoundException();
    return a;
  }

  async list(patientId: string) {
    const rows = await this.prisma.appointment.findMany({ where: { patientId }, include: INCLUDE, orderBy: { slot: { start: 'asc' } } });
    const now = new Date();
    const upcoming = rows.filter((a) => a.status === 'BOOKED' && a.slot.end > now).map((a) => this.dto(a));
    const past = rows.filter((a) => a.status !== 'BOOKED' || a.slot.end <= now).reverse().map((a) => this.dto(a));
    return { upcoming, past, next: upcoming[0] ?? null };
  }

  async book(patientId: string, dto: BookAppointmentDto) {
    const slot = await this.prisma.availabilitySlot.findUnique({ where: { id: dto.slotId } });
    if (!slot || slot.start <= new Date()) throw new NotFoundException('This time is no longer available');
    if (dto.paymentMethod === 'CARD' && !slot.feeIQD) throw new BadRequestException('This appointment is paid at reception');

    const appointmentId = await this.prisma.$transaction(async (tx) => {
      // Claim the slot atomically: only succeeds if it is still OPEN.
      const claimed = await tx.availabilitySlot.updateMany({ where: { id: slot.id, status: 'OPEN' }, data: { status: 'BOOKED' } });
      if (claimed.count !== 1) throw new ConflictException('Someone has just booked this time. Choose another.');
      const appt = await tx.appointment.create({
        data: {
          patientId, slotId: slot.id, facilityId: slot.facilityId, clinicianId: slot.clinicianId, service: slot.service,
          reason: dto.reason || null, shareRecord: dto.shareRecord, paymentMethod: dto.paymentMethod,
          status: dto.paymentMethod === 'CARD' ? 'PENDING_PAYMENT' : 'BOOKED',
        },
      });
      return appt.id;
    });

    if (dto.paymentMethod === 'CARD') {
      try {
        await this.payments.chargeSavedCard({ patientId, cardId: dto.cardId, amountIQD: slot.feeIQD!, purpose: 'APPOINTMENT', facilityId: slot.facilityId, appointmentId });
        await this.prisma.appointment.update({ where: { id: appointmentId }, data: { status: 'BOOKED' } });
      } catch (e) {
        await this.prisma.$transaction([
          this.prisma.appointment.update({ where: { id: appointmentId }, data: { status: 'CANCELLED', cancelReason: 'Payment failed' } }),
          this.prisma.availabilitySlot.update({ where: { id: slot.id }, data: { status: 'OPEN' } }),
        ]);
        throw e;
      }
    }
    return this.dto(await this.findOne(appointmentId));
  }

  async cancel(patientId: string, id: string) {
    const a = await this.findOne(id);
    if (a.patientId !== patientId) throw new NotFoundException();
    if (a.status !== 'BOOKED' && a.status !== 'PENDING_PAYMENT') throw new BadRequestException('Already cancelled or finished');
    await this.prisma.$transaction([
      this.prisma.appointment.update({ where: { id }, data: { status: 'CANCELLED', cancelReason: 'Cancelled by patient' } }),
      this.prisma.availabilitySlot.update({ where: { id: a.slotId }, data: { status: 'OPEN' } }),
    ]);
    // Refunds follow each facility's cancellation rules (later phase).
    return this.dto(await this.findOne(id));
  }
}
