import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ClientIp, CurrentUser, PatientOnly } from '../auth/decorators';
import type { AuthUser } from '../auth/auth.types';
import { ActingFor, PatientContext } from '../common/acting-for';
import { AuditService } from '../audit/audit.service';
import { AppointmentsService } from './appointments.service';
import { BookAppointmentDto } from './appointments.dto';

@ApiTags('appointments')
@ApiBearerAuth()
@PatientOnly()
@Controller('appointments')
export class AppointmentsController {
  constructor(
    private readonly appts: AppointmentsService,
    private readonly ctx: PatientContext,
    private readonly audit: AuditService,
  ) {}

  @Get()
  async list(@CurrentUser() user: AuthUser, @ActingFor() actingFor?: string) {
    return this.appts.list(await this.ctx.resolve(user, actingFor));
  }

  @Post()
  async book(@CurrentUser() user: AuthUser, @Body() dto: BookAppointmentDto, @ActingFor() actingFor: string | undefined, @ClientIp() ip?: string) {
    const patientId = await this.ctx.resolve(user, actingFor);
    const result = await this.appts.book(patientId, dto);
    await this.audit.record({ actor: user, action: 'create', resource: 'appointment', resourceId: result.id, patientId, ip });
    return result;
  }

  @Post(':id/cancel')
  @HttpCode(200)
  async cancel(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string, @ActingFor() actingFor: string | undefined, @ClientIp() ip?: string) {
    const patientId = await this.ctx.resolve(user, actingFor);
    const result = await this.appts.cancel(patientId, id);
    await this.audit.record({ actor: user, action: 'cancel', resource: 'appointment', resourceId: id, patientId, ip });
    return result;
  }
}
