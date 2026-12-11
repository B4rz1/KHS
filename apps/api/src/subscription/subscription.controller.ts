import { Body, Controller, Get, Inject, NotFoundException, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { CurrentUser, PatientOnly } from '../auth/decorators';
import type { AuthUser } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import { ENV, type Env } from '../config/env';
import { PaymentsService } from './payments.service';

class ChangePlanDto {
  @ApiProperty({ enum: ['MONTHLY', 'YEARLY'] }) @IsIn(['MONTHLY', 'YEARLY']) plan: 'MONTHLY' | 'YEARLY';
  @ApiProperty({ required: false }) @IsOptional() @IsUUID() cardId?: string;
}

@ApiTags('subscription')
@ApiBearerAuth()
@PatientOnly()
@Controller('subscription')
export class SubscriptionController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly payments: PaymentsService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  @Get('plans')
  plans() {
    return [
      { plan: 'MONTHLY', priceIQD: this.env.subscriptionMonthlyIQD },
      { plan: 'YEARLY', priceIQD: this.env.subscriptionYearlyIQD, saveIQD: this.env.subscriptionMonthlyIQD * 12 - this.env.subscriptionYearlyIQD },
    ];
  }

  @Get()
  async mine(@CurrentUser() user: AuthUser) {
    const sub = await this.prisma.subscription.findUnique({ where: { patientId: user.profileId } });
    const history = await this.prisma.payment.findMany({
      where: { patientId: user.profileId, purpose: 'SUBSCRIPTION' },
      orderBy: { createdAt: 'desc' },
      select: { id: true, amountIQD: true, status: true, paidAt: true, cardBrand: true, cardLast4: true },
    });
    const cards = await this.payments.cards(user.profileId);
    return { subscription: sub, history, cards, plans: this.plans() };
  }

  /** Switching takes effect at the next renewal; the next payment uses the new price. */
  @Post('plan')
  async change(@CurrentUser() user: AuthUser, @Body() dto: ChangePlanDto) {
    const sub = await this.prisma.subscription.findUnique({ where: { patientId: user.profileId } });
    if (!sub) throw new NotFoundException('No subscription');
    const updated = await this.prisma.subscription.update({ where: { id: sub.id }, data: { plan: dto.plan } });
    const price = dto.plan === 'YEARLY' ? this.env.subscriptionYearlyIQD : this.env.subscriptionMonthlyIQD;
    return { subscription: updated, nextPaymentIQD: price, nextPaymentOn: updated.renewsOn };
  }
}
