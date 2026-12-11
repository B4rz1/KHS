import { Body, Controller, Get, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiTags } from '@nestjs/swagger';
import { ClientIp, CurrentUser, PatientOnly } from '../auth/decorators';
import type { AuthUser } from '../auth/auth.types';
import { ACTING_FOR_HEADER, ActingFor, PatientContext } from '../common/acting-for';
import { AuditService } from '../audit/audit.service';
import { PatientsService } from './patients.service';
import { CookieChoicesDto, UpdateProfileDto } from './patients.dto';

@ApiTags('patient')
@ApiBearerAuth()
@ApiHeader({ name: ACTING_FOR_HEADER, required: false, description: 'Child patient id, when a parent manages a child' })
@PatientOnly()
@Controller('me')
export class PatientsController {
  constructor(
    private readonly patients: PatientsService,
    private readonly ctx: PatientContext,
    private readonly audit: AuditService,
  ) {}

  @Get()
  async me(@CurrentUser() user: AuthUser, @ActingFor() actingFor?: string) {
    const id = await this.ctx.resolve(user, actingFor);
    return this.patients.profile(id);
  }

  @Patch()
  async update(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto, @ActingFor() actingFor: string | undefined, @ClientIp() ip?: string) {
    const id = await this.ctx.resolve(user, actingFor);
    await this.audit.record({ actor: user, action: 'update', resource: 'patient', resourceId: id, patientId: id, ip });
    return this.patients.update(id, dto);
  }

  @Get('family')
  family(@CurrentUser() user: AuthUser) {
    return this.patients.family(user.profileId);
  }

  @Get('emergency-card')
  async emergencyCard(@CurrentUser() user: AuthUser, @ActingFor() actingFor?: string) {
    const id = await this.ctx.resolve(user, actingFor);
    return this.patients.emergencyCard(id);
  }

  @Get('consents')
  consents(@CurrentUser() user: AuthUser) {
    return this.patients.consents(user.profileId);
  }

  @Post('cookies')
  cookies(@CurrentUser() user: AuthUser, @Body() dto: CookieChoicesDto) {
    return this.patients.saveCookieChoices(user.profileId, dto.preferences, dto.statistics);
  }

  @Get('export')
  async export(@CurrentUser() user: AuthUser, @ActingFor() actingFor: string | undefined, @ClientIp() ip?: string) {
    const id = await this.ctx.resolve(user, actingFor);
    await this.audit.record({ actor: user, action: 'read', resource: 'export', patientId: id, ip });
    return this.patients.export(id);
  }
}
