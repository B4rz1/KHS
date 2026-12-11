import { Module } from '@nestjs/common';
import { SubscriptionController } from './subscription.controller';
import { PaymentsService } from './payments.service';

@Module({ controllers: [SubscriptionController], providers: [PaymentsService], exports: [PaymentsService] })
export class SubscriptionModule {}
