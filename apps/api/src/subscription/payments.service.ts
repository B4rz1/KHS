import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { PaymentPurpose } from '../generated/prisma/client';
import { randomToken } from '../auth/crypto.util';

export interface ChargeInput {
  patientId: string;
  cardId?: string;
  amountIQD: number;
  purpose: PaymentPurpose;
  facilityId?: string;
  appointmentId?: string;
}

/**
 * Payment gateway boundary. Today: a mock that always succeeds.
 * Later: Areeba-Iraq or PayTabs hosted page / SDK (PAYMENT_GATEWAY). KHS never
 * sees card numbers; it keeps only the gateway reference, brand and last 4.
 */
@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async chargeSavedCard(input: ChargeInput) {
    const card = input.cardId
      ? await this.prisma.savedCard.findFirst({ where: { id: input.cardId, patientId: input.patientId } })
      : await this.prisma.savedCard.findFirst({ where: { patientId: input.patientId }, orderBy: { createdAt: 'asc' } });
    if (!card) throw new BadRequestException('Add a Visa or Mastercard first');
    return this.prisma.payment.create({
      data: {
        patientId: input.patientId,
        facilityId: input.facilityId ?? null,
        appointmentId: input.appointmentId ?? null,
        purpose: input.purpose,
        amountIQD: input.amountIQD,
        provider: 'mock',
        providerReference: `mock_${randomToken(9)}`,
        cardBrand: card.brand,
        cardLast4: card.last4,
        status: 'PAID',
        paidAt: new Date(),
      },
    });
  }

  cards(patientId: string) {
    return this.prisma.savedCard.findMany({ where: { patientId }, orderBy: { createdAt: 'asc' }, select: { id: true, brand: true, last4: true, expMonth: true, expYear: true } });
  }
}
