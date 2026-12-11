import { Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ClientIp, ClinicianOnly, CurrentUser } from '../auth/decorators';
import type { AuthUser } from '../auth/auth.types';
import { StaffRoleGuard, StaffRoles } from '../staff/staff-role.guard';
import { PharmacyService } from './pharmacy.service';

@ApiTags('pharmacy')
@ApiBearerAuth()
@ClinicianOnly()
@StaffRoles('PHARMACIST')
@UseGuards(StaffRoleGuard)
@Controller('pharmacy')
export class PharmacyController {
  constructor(private readonly svc: PharmacyService) {}

  /** Electronic prescriptions sent to this pharmacy. status: todo (approved), ready, collected. */
  @Get('prescriptions')
  list(@CurrentUser() u: AuthUser, @Query('status') status = 'todo', @Query('q') q = '') {
    return this.svc.list(u.profileId, status, q);
  }

  @Get('summary')
  summary(@CurrentUser() u: AuthUser) {
    return this.svc.summary(u.profileId);
  }

  @Post('prescriptions/:id/ready')
  @HttpCode(200)
  ready(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    return this.svc.advance(u, id, 'READY', ip);
  }

  @Post('prescriptions/:id/collected')
  @HttpCode(200)
  collected(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    return this.svc.advance(u, id, 'COLLECTED', ip);
  }
}
