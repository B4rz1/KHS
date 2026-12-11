import { Controller, Get, NotFoundException, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import type { Prisma, ServiceType } from '../generated/prisma/client';

const SERVICES: ServiceType[] = ['GENERAL', 'SPECIALIST', 'LAB_TEST', 'IMAGING', 'VIDEO'];

export function toFacilityDto(f: { id: string; name: string; kind: string; typeLabel: string; sector: string; city: string; address?: string | null }) {
  return { id: f.id, name: f.name, kind: f.kind, typeLabel: f.typeLabel, sector: f.sector, city: f.city, address: f.address ?? null };
}

@ApiTags('facilities')
@ApiBearerAuth()
@Controller('facilities')
export class FacilitiesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiQuery({ name: 'sector', required: false, enum: ['PUBLIC', 'PRIVATE'] })
  @ApiQuery({ name: 'type', required: false, enum: ['hospitals', 'clinics'] })
  @ApiQuery({ name: 'q', required: false })
  async list(@Query('sector') sector?: string, @Query('type') type?: string, @Query('q') q?: string) {
    const where: Prisma.FacilityWhereInput = { kind: { not: 'PHARMACY' } };
    if (sector === 'PUBLIC' || sector === 'PRIVATE') where.sector = sector;
    if (type === 'hospitals') where.kind = 'HOSPITAL';
    if (type === 'clinics') where.kind = { in: ['CLINIC', 'HEALTH_CENTRE'] };
    if (q) where.OR = [{ name: { contains: q, mode: 'insensitive' } }, { city: { contains: q, mode: 'insensitive' } }, { typeLabel: { contains: q, mode: 'insensitive' } }];
    const rows = await this.prisma.facility.findMany({ where, orderBy: [{ sector: 'asc' }, { name: 'asc' }] });
    return rows.map(toFacilityDto);
  }

  @Get('pharmacies')
  async pharmacies() {
    const rows = await this.prisma.facility.findMany({ where: { kind: 'PHARMACY' }, orderBy: { name: 'asc' } });
    return rows.map(toFacilityDto);
  }

  /** Free times for a service over the coming working days. */
  @Get(':id/slots')
  @ApiQuery({ name: 'service', required: true, enum: SERVICES })
  async slots(@Param('id', ParseUUIDPipe) id: string, @Query('service') service: string) {
    if (!SERVICES.includes(service as ServiceType)) throw new NotFoundException('Unknown service');
    const facility = await this.prisma.facility.findUnique({ where: { id } });
    if (!facility) throw new NotFoundException();
    const slots = await this.prisma.availabilitySlot.findMany({
      where: { facilityId: id, service: service as ServiceType, status: 'OPEN', start: { gt: new Date() } },
      include: { clinician: { select: { fullName: true, specialty: true } } },
      orderBy: { start: 'asc' },
      take: 200,
    });
    return {
      facility: toFacilityDto(facility),
      slots: slots.map((s) => ({ id: s.id, start: s.start.toISOString(), end: s.end.toISOString(), feeIQD: s.feeIQD, mode: s.mode, clinician: s.clinician?.fullName ?? null })),
    };
  }
}
