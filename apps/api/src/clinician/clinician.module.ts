import { Module } from '@nestjs/common';
import { ClinicianController } from './clinician.controller';
import { ClinicianService } from './clinician.service';
import { HospitalController } from '../hospital/hospital.controller';
import { HospitalService } from '../hospital/hospital.service';
import { RecordsModule } from '../records/records.module';
import { PatientsModule } from '../patients/patients.module';
import { OrdersController } from '../orders/orders.controller';
import { OrdersService } from '../orders/orders.service';
import { MinistryAccessController, PatientAccessController, StaffAccessController } from '../access/access.controller';

@Module({ imports: [RecordsModule, PatientsModule], controllers: [ClinicianController, OrdersController, HospitalController, PatientAccessController, StaffAccessController, MinistryAccessController], providers: [ClinicianService, OrdersService, HospitalService], exports: [ClinicianService] })
export class ClinicianModule {}
