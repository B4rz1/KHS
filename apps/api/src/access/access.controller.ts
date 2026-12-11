import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';
import { ClientIp, ClinicianOnly, CurrentUser, PatientOnly } from '../auth/decorators';
import type { AuthUser } from '../auth/auth.types';
import { ActingFor, PatientContext } from '../common/acting-for';
import { CLINICAL, StaffRoleGuard, StaffRoles } from '../staff/staff-role.guard';
import { AuditService } from '../audit/audit.service';
import { AccessService } from './access.service';
import { ClinicianService } from '../clinician/clinician.service';

export class SharingDto {
  @ApiProperty() @IsBoolean() privateSector: boolean;
}

/** Patients: one timeline across departments, and control over who sees the record. */
@ApiTags('record')
@ApiBearerAuth()
@PatientOnly()
@Controller('record')
export class PatientAccessController {
  constructor(private readonly access: AccessService, private readonly ctx: PatientContext) {}

  @Get('timeline')
  async timeline(@CurrentUser() u: AuthUser, @ActingFor() actingFor?: string) {
    return this.access.timeline(await this.ctx.resolve(u, actingFor));
  }

  @Get('sharing')
  async sharing(@CurrentUser() u: AuthUser, @ActingFor() actingFor?: string) {
    return this.access.sharing(await this.ctx.resolve(u, actingFor));
  }

  @Post('sharing')
  @HttpCode(200)
  async setSharing(@CurrentUser() u: AuthUser, @Body() dto: SharingDto, @ActingFor() actingFor?: string, @ClientIp() ip?: string) {
    return this.access.setPrivateSharing(u, await this.ctx.resolve(u, actingFor), dto.privateSector, ip);
  }
}

/** Staff: my own access, and a patient's timeline when I am caring for them. */
@ApiTags('clinician')
@ApiBearerAuth()
@ClinicianOnly()
@Controller('clinician')
export class StaffAccessController {
  constructor(private readonly access: AccessService, private readonly clinician: ClinicianService, private readonly audit: AuditService) {}

  @Get('access')
  mine(@CurrentUser() u: AuthUser) {
    return this.access.staffAccess(u);
  }

  @Get('patients/:id/timeline')
  @StaffRoles(...CLINICAL)
  @UseGuards(StaffRoleGuard)
  async timeline(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    await this.clinician.requireCare(u, id);
    await this.audit.record({ actor: u, action: 'read', resource: 'timeline', patientId: id, ip });
    return this.access.timeline(id);
  }
}

/** Ministry: who opened records nationally, emergency access and the role matrix. */
@ApiTags('ministry')
@ApiBearerAuth()
@ClinicianOnly()
@StaffRoles('MINISTRY')
@UseGuards(StaffRoleGuard)
@Controller('ministry')
export class MinistryAccessController {
  constructor(private readonly access: AccessService) {}

  @Get('access-audit')
  audit() {
    return this.access.nationalAudit();
  }
}
