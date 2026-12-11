import { Body, Controller, Get, HttpCode, Module, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsIn, IsInt, IsObject, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { ClientIp, ClinicianOnly, CurrentUser, PatientOnly } from '../auth/decorators';
import type { AuthUser } from '../auth/auth.types';
import { ACTING_FOR_HEADER, ActingFor, PatientContext } from '../common/acting-for';
import { CLINICAL, StaffRoleGuard, StaffRoles } from '../staff/staff-role.guard';
import { ClinicianModule } from '../clinician/clinician.module';
import { VitalsService } from './vitals.service';
import { EPI, OBS, VACCINE_NAME } from './schedule';

export class ObservationsDto {
  @ApiProperty({ example: { BP_SYS: 132, BP_DIA: 84, WEIGHT: 82.5 }, description: `Codes: ${Object.keys(OBS).join(', ')}` })
  @IsObject() values: Record<string, number>;
}

export class ImmunisationDto {
  @ApiProperty({ enum: Object.keys(VACCINE_NAME) }) @IsIn(Object.keys(VACCINE_NAME)) vaccine: string;
  @ApiProperty() @IsInt() @Min(1) @Max(10) dose: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(40) batchNo?: string;
  @ApiPropertyOptional({ example: '2026-12-11' }) @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) givenOn?: string;
}

@ApiTags('patient')
@ApiBearerAuth()
@ApiHeader({ name: ACTING_FOR_HEADER, required: false })
@PatientOnly()
@Controller('me/health')
export class MyHealthController {
  constructor(private readonly svc: VitalsService, private readonly ctx: PatientContext) {}

  @Get()
  async summary(@CurrentUser() u: AuthUser, @ActingFor() actingFor?: string) {
    return this.svc.summary(await this.ctx.resolve(u, actingFor));
  }
}

@ApiTags('clinician')
@ApiBearerAuth()
@ClinicianOnly()
@StaffRoles(...CLINICAL)
@UseGuards(StaffRoleGuard)
@Controller('clinician')
export class ClinicianVitalsController {
  constructor(private readonly svc: VitalsService) {}

  @Get('vaccines')
  vaccines() {
    return { schedule: EPI, names: VACCINE_NAME, measurements: OBS };
  }

  @Get('patients/:id/health')
  health(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.clinicianSummary(u, id);
  }

  @Post('patients/:id/observations') @HttpCode(201)
  observe(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ObservationsDto, @ClientIp() ip?: string) {
    return this.svc.record(u, id, dto.values, ip);
  }

  @Post('patients/:id/immunisations') @HttpCode(201)
  immunise(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ImmunisationDto, @ClientIp() ip?: string) {
    return this.svc.immunise(u, id, dto, ip);
  }
}

@Module({ imports: [ClinicianModule], controllers: [MyHealthController, ClinicianVitalsController], providers: [VitalsService], exports: [VitalsService] })
export class VitalsModule {}
