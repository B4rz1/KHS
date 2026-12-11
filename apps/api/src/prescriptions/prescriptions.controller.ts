import { BadRequestException, Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, IsOptional, IsUUID } from 'class-validator';
import { ClientIp, CurrentUser, PatientOnly } from '../auth/decorators';
import type { AuthUser } from '../auth/auth.types';
import { ActingFor, PatientContext } from '../common/acting-for';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { toFacilityDto } from '../facilities/facilities.controller';

class RenewDto {
  @ApiProperty({ type: [String] }) @IsArray() @ArrayMinSize(1) @IsUUID('all', { each: true }) prescriptionIds: string[];
  @ApiProperty({ required: false }) @IsOptional() @IsUUID() pharmacyId?: string;
}

@ApiTags('prescriptions')
@ApiBearerAuth()
@PatientOnly()
@Controller('prescriptions')
export class PrescriptionsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ctx: PatientContext,
    private readonly audit: AuditService,
  ) {}

  @Get()
  async list(@CurrentUser() user: AuthUser, @ActingFor() actingFor?: string) {
    const patientId = await this.ctx.resolve(user, actingFor);
    const [patient, meds, requests] = await Promise.all([
      this.prisma.patient.findUnique({ where: { id: patientId }, include: { nominatedPharmacy: true } }),
      this.prisma.prescription.findMany({ where: { patientId, status: 'ACTIVE', repeat: true }, orderBy: { createdAt: 'asc' } }),
      this.prisma.prescriptionRequest.findMany({
        where: { patientId },
        include: { items: { include: { prescription: true } }, pharmacy: true },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ]);
    return {
      pharmacy: patient?.nominatedPharmacy ? toFacilityDto(patient.nominatedPharmacy) : null,
      medicines: meds.map((m) => ({ id: m.id, name: m.medicationName, dose: m.dose, quantity: m.quantity, lastIssuedAt: m.lastIssuedAt })),
      requests: requests.map((r) => ({
        id: r.id,
        status: r.status,
        createdAt: r.createdAt,
        decidedAt: r.decidedAt,
        medicines: r.items.map((i) => i.prescription.medicationName),
        pharmacy: r.pharmacy?.name ?? null,
      })),
    };
  }

  @Post('requests')
  async request(@CurrentUser() user: AuthUser, @Body() dto: RenewDto, @ActingFor() actingFor: string | undefined, @ClientIp() ip?: string) {
    const patientId = await this.ctx.resolve(user, actingFor);
    const owned = await this.prisma.prescription.count({ where: { id: { in: dto.prescriptionIds }, patientId, status: 'ACTIVE' } });
    if (owned !== dto.prescriptionIds.length) throw new BadRequestException('Choose medicines from your list');
    const patient = await this.prisma.patient.findUnique({ where: { id: patientId } });
    const req = await this.prisma.prescriptionRequest.create({
      data: {
        patientId,
        pharmacyId: dto.pharmacyId ?? patient?.nominatedPharmacyId ?? null,
        items: { create: dto.prescriptionIds.map((prescriptionId) => ({ prescriptionId })) },
      },
    });
    await this.audit.record({ actor: user, action: 'create', resource: 'prescription-request', resourceId: req.id, patientId, ip });
    return { id: req.id, status: req.status };
  }
}
