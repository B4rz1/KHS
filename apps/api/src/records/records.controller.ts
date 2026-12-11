import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ClientIp, CurrentUser, PatientOnly } from '../auth/decorators';
import type { AuthUser } from '../auth/auth.types';
import { ActingFor, PatientContext } from '../common/acting-for';
import { AuditService } from '../audit/audit.service';
import { RecordsService } from './records.service';

@ApiTags('record')
@ApiBearerAuth()
@PatientOnly()
@Controller('record')
export class RecordsController {
  constructor(
    private readonly records: RecordsService,
    private readonly ctx: PatientContext,
    private readonly audit: AuditService,
  ) {}

  @Get()
  async mine(@CurrentUser() user: AuthUser, @ActingFor() actingFor: string | undefined, @ClientIp() ip?: string) {
    const patientId = await this.ctx.resolve(user, actingFor);
    await this.audit.record({ actor: user, action: 'read', resource: 'record', patientId, ip });
    return this.records.record(patientId);
  }

  /** Who opened my record: patients can see every access. */
  @Get('access-log')
  async accessLog(@CurrentUser() user: AuthUser, @ActingFor() actingFor?: string) {
    const patientId = await this.ctx.resolve(user, actingFor);
    return this.records.accessLog(patientId);
  }
}
