import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ClientIp, ClinicianOnly, CurrentUser } from '../auth/decorators';
import type { AuthUser } from '../auth/auth.types';
import { StaffRoleGuard, StaffRoles } from '../staff/staff-role.guard';
import { RadiologyService } from './radiology.service';
import { PerformDto, ReportDto, ScheduleDto } from './radiology.dto';

@ApiTags('radiology')
@ApiBearerAuth()
@ClinicianOnly()
@StaffRoles('RADIOLOGY')
@UseGuards(StaffRoleGuard)
@Controller('radiology')
export class RadiologyController {
  constructor(private readonly svc: RadiologyService) {}

  @Get('summary')
  summary(@CurrentUser() u: AuthUser) { return this.svc.summary(u.profileId); }

  /** status: ordered, scheduled, performed, reported. */
  @Get('orders')
  list(@CurrentUser() u: AuthUser, @Query('status') status = 'ordered', @Query('q') q = '') { return this.svc.list(u.profileId, status, q); }

  @Get('orders/:id')
  one(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) { return this.svc.one(u, id, ip); }

  @Post('orders/:id/schedule') @HttpCode(200)
  schedule(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ScheduleDto, @ClientIp() ip?: string) { return this.svc.schedule(u, id, dto, ip); }

  @Post('orders/:id/performed') @HttpCode(200)
  perform(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: PerformDto, @ClientIp() ip?: string) { return this.svc.perform(u, id, dto, ip); }

  @Post('orders/:id/report') @HttpCode(200)
  report(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReportDto, @ClientIp() ip?: string) { return this.svc.report(u, id, dto, ip); }
}
