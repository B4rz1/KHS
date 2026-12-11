import { Module } from '@nestjs/common';
import { ClinicianController } from './clinician.controller';
import { ClinicianService } from './clinician.service';
import { RecordsModule } from '../records/records.module';
import { PatientsModule } from '../patients/patients.module';
import { OrdersController } from '../orders/orders.controller';
import { OrdersService } from '../orders/orders.service';

@Module({ imports: [RecordsModule, PatientsModule], controllers: [ClinicianController, OrdersController], providers: [ClinicianService, OrdersService] })
export class ClinicianModule {}
