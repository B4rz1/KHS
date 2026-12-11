import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ClientIp, ClinicianOnly, CurrentUser } from '../auth/decorators';
import type { AuthUser } from '../auth/auth.types';
import { StaffRoleGuard, StaffRoles } from '../staff/staff-role.guard';
import { EnterResultsDto } from './lab.dto';
import { LabService } from './lab.service';

@ApiTags('lab')
@ApiBearerAuth()
@ClinicianOnly()
@StaffRoles('LAB')
@UseGuards(StaffRoleGuard)
@Controller('lab')
export class LabController {
  constructor(private readonly svc: LabService) {}

  @Get('summary')
  summary(@CurrentUser() u: AuthUser) {
    return this.svc.summary(u.profileId);
  }

  /** Worklist. status: ordered, sample, resulted. */
  @Get('orders')
  list(@CurrentUser() u: AuthUser, @Query('status') status = 'ordered', @Query('q') q = '') {
    return this.svc.list(u.profileId, status, q);
  }

  @Get('orders/:id')
  one(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    return this.svc.one(u, id, ip);
  }

  @Post('orders/:id/sample')
  @HttpCode(200)
  sample(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    return this.svc.sample(u, id, ip);
  }

  @Post('orders/:id/results')
  @HttpCode(200)
  results(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: EnterResultsDto, @ClientIp() ip?: string) {
    return this.svc.results(u, id, dto, ip);
  }
}
