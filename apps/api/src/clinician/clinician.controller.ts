import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { CLINICAL, StaffRoleGuard, StaffRoles } from '../staff/staff-role.guard';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ClientIp, ClinicianOnly, CurrentUser } from '../auth/decorators';
import type { AuthUser } from '../auth/auth.types';
import { ClinicianService } from './clinician.service';
import { AddEntryDto, BreakGlassDto, ContactDto, DecideDto, SessionDto } from './clinician.dto';
import { SendMessageDto } from '../messages/messages.controller';

@ApiTags('clinician')
@ApiBearerAuth()
@ClinicianOnly()
@StaffRoles(...CLINICAL)
@UseGuards(StaffRoleGuard)
@Controller('clinician')
export class ClinicianController {
  constructor(private readonly svc: ClinicianService) {}

  @Get('me')
  me(@CurrentUser() u: AuthUser) {
    return this.svc.me(u.profileId);
  }

  @Get('schedule')
  schedule(@CurrentUser() u: AuthUser) {
    return this.svc.schedule(u.profileId);
  }

  @Get('patients')
  search(@Query('q') q = '') {
    return this.svc.search(q);
  }

  @Get('patients/:id')
  patient(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    return this.svc.patient(u, id, ip);
  }

  @Post('patients/:id/break-glass')
  @HttpCode(200)
  breakGlass(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: BreakGlassDto, @ClientIp() ip?: string) {
    return this.svc.breakGlass(u, id, dto.reason, ip);
  }

  @Post('patients/:id/entries')
  addEntry(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: AddEntryDto, @ClientIp() ip?: string) {
    return this.svc.addEntry(u, id, dto, ip);
  }

  @Post('patients/:id/message')
  contact(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ContactDto, @ClientIp() ip?: string) {
    return this.svc.contactPatient(u, id, dto.body.trim(), ip);
  }

  @Get('availability')
  availability(@CurrentUser() u: AuthUser) {
    return this.svc.availability(u.profileId);
  }

  @Post('availability/:slotId/toggle')
  @HttpCode(200)
  toggle(@CurrentUser() u: AuthUser, @Param('slotId', ParseUUIDPipe) slotId: string) {
    return this.svc.toggleSlot(u.profileId, slotId);
  }

  @Post('availability/sessions')
  addSession(@CurrentUser() u: AuthUser, @Body() dto: SessionDto) {
    return this.svc.addSession(u.profileId, dto);
  }

  @Get('rx-requests')
  rx(@CurrentUser() u: AuthUser) {
    return this.svc.rxRequests(u.profileId);
  }

  @StaffRoles('DOCTOR')
  @Post('rx-requests/:id/decide')
  @HttpCode(200)
  decide(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: DecideDto, @ClientIp() ip?: string) {
    return this.svc.decide(u, id, dto.decision, ip);
  }

  @Get('conversations')
  inbox(@CurrentUser() u: AuthUser) {
    return this.svc.inbox(u.profileId);
  }

  @Get('conversations/:id')
  thread(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.thread(u, id);
  }

  @Post('conversations/:id/messages')
  reply(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SendMessageDto) {
    return this.svc.reply(u, id, dto.body.trim());
  }
}
