import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ClientIp, ClinicianOnly, CurrentUser } from '../auth/decorators';
import type { AuthUser } from '../auth/auth.types';
import { CLINICAL, StaffRoleGuard, StaffRoles } from '../staff/staff-role.guard';
import { HospitalService } from './hospital.service';
import { AdmitDto, ArrivalDto, DischargeDto, EdDischargeDto, ElectiveAdmitDto, MoveDto, TriageDto } from './hospital.dto';

type U = AuthUser;
const id = () => Param('id', ParseUUIDPipe);

@ApiTags('hospital')
@ApiBearerAuth()
@ClinicianOnly()
@StaffRoles(...CLINICAL)
@UseGuards(StaffRoleGuard)
@Controller('hospital')
export class HospitalController {
  constructor(private readonly svc: HospitalService) {}

  @Get('summary') summary(@CurrentUser() u: U) { return this.svc.summary(u.profileId); }

  /** scope: active (waiting and in treatment) or done (last 48 hours). */
  @Get('ed') ed(@CurrentUser() u: U, @Query('scope') scope = 'active') { return this.svc.edBoard(u.profileId, scope); }
  @Post('ed') arrival(@CurrentUser() u: U, @Body() dto: ArrivalDto, @ClientIp() ip?: string) { return this.svc.arrival(u, dto, ip); }
  @Post('ed/:id/triage') @HttpCode(200) triage(@CurrentUser() u: U, @id() i: string, @Body() dto: TriageDto, @ClientIp() ip?: string) { return this.svc.triage(u, i, dto, ip); }
  @Post('ed/:id/seen') @HttpCode(200) seen(@CurrentUser() u: U, @id() i: string, @ClientIp() ip?: string) { return this.svc.seen(u, i, ip); }
  @Post('ed/:id/discharge') @HttpCode(200) edDischarge(@CurrentUser() u: U, @id() i: string, @Body() dto: EdDischargeDto, @ClientIp() ip?: string) { return this.svc.edDischarge(u, i, dto, ip); }
  @Post('ed/:id/admit') @HttpCode(200) edAdmit(@CurrentUser() u: U, @id() i: string, @Body() dto: AdmitDto, @ClientIp() ip?: string) { return this.svc.edAdmit(u, i, dto, ip); }

  @Get('wards') wards(@CurrentUser() u: U) { return this.svc.wards(u.profileId); }
  @Post('admissions') admit(@CurrentUser() u: U, @Body() dto: ElectiveAdmitDto, @ClientIp() ip?: string) { return this.svc.electiveAdmit(u, dto, ip); }
  @Post('admissions/:id/move') @HttpCode(200) move(@CurrentUser() u: U, @id() i: string, @Body() dto: MoveDto, @ClientIp() ip?: string) { return this.svc.move(u, i, dto, ip); }
  @Post('admissions/:id/discharge') @HttpCode(200) discharge(@CurrentUser() u: U, @id() i: string, @Body() dto: DischargeDto, @ClientIp() ip?: string) { return this.svc.discharge(u, i, dto, ip); }
}
