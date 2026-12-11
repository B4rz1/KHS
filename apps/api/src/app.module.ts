import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerModule } from '@nestjs/throttler';
import { SessionThrottlerGuard } from './common/session-throttler.guard';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ConfigModule } from './config/config.module';
import { PrismaModule } from './prisma/prisma.module';
import { AuditModule } from './audit/audit.module';
import { CommonModule } from './common/common.module';
import { AuthModule } from './auth/auth.module';
import { HealthController } from './health/health.controller';
import { PatientsModule } from './patients/patients.module';
import { FacilitiesModule } from './facilities/facilities.module';
import { DirectoryModule } from './directory/directory.module';
import { AppointmentsModule } from './appointments/appointments.module';
import { PrescriptionsModule } from './prescriptions/prescriptions.module';
import { MessagesModule } from './messages/messages.module';
import { RecordsModule } from './records/records.module';
import { SubscriptionModule } from './subscription/subscription.module';
import { StaffModule } from './staff/staff.module';
import { PharmacyModule } from './pharmacy/pharmacy.module';
import { LabModule } from './lab/lab.module';
import { ClinicianModule } from './clinician/clinician.module';
import { AccessModule } from './access/access.module';
import { RegistrationModule } from './registration/registration.module';

/** The Expo web build. Served by this API so one Railway service hosts the website and the API. */
function webDist(): string | null {
  const candidates = [process.env.WEB_DIST_DIR, resolve(__dirname, '../../../mobile/dist'), resolve(process.cwd(), 'apps/mobile/dist'), resolve(process.cwd(), '../mobile/dist')];
  for (const c of candidates) if (c && existsSync(join(c, 'index.html'))) return c;
  return null;
}

const web = webDist();

/** Built files have a content hash in their name, so browsers may keep them for a year. Pages are always checked. */
function staticCacheHeaders(res: { setHeader(k: string, v: string): void }, path: string) {
  if (/[\\/](_expo[\\/]static|assets)[\\/]/.test(path)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  else res.setHeader('Cache-Control', 'no-cache');
}

import { RadiologyModule } from './radiology/radiology.module';
import { MedicinesModule } from './medicines/medicines.module';
import { MinistryModule } from './ministry/ministry.module';
import { CareModule } from './care/care.controller';
import { FhirModule } from './fhir/fhir.controller';
import { VitalsModule } from './vitals/vitals.controller';
@Module({
  imports: [
    ConfigModule,
    // 10 requests a second per session on average: screens load several things at once.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 600 }]),
    ...(web ? [ServeStaticModule.forRoot({ rootPath: web, exclude: ['/api/{*path}'], serveStaticOptions: { setHeaders: staticCacheHeaders } })] : []),
    PrismaModule,
    AuditModule,
    CommonModule,
    AuthModule,
    PatientsModule,
    FacilitiesModule,
    DirectoryModule,
    AppointmentsModule,
    PrescriptionsModule,
    MessagesModule,
    RecordsModule,
    SubscriptionModule,
    StaffModule,
    AccessModule,
    ClinicianModule,
    PharmacyModule,
    LabModule,
    RadiologyModule,
    MedicinesModule,
    MinistryModule,
    CareModule,
    FhirModule,
    VitalsModule,
    RegistrationModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: SessionThrottlerGuard }],
})
export class AppModule {}

export const WEB_DIST = web;
