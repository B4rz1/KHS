import { Controller, Get, NotFoundException, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiQuery, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/decorators';
import { PrismaService } from '../prisma/prisma.service';
import type { Facility, FacilityKind, Prisma } from '../generated/prisma/client';

const GOVERNORATES = ['Erbil', 'Sulaymaniyah', 'Duhok', 'Halabja', 'Garmiyan', 'Raparin'] as const;
const KINDS: FacilityKind[] = ['HOSPITAL', 'CLINIC', 'HEALTH_CENTRE', 'PHARMACY', 'LAB', 'IMAGING'];
const PAGE = 24;

/** Usual opening for a facility, as a key the app translates. */
export function hoursOf(f: Pick<Facility, 'open24h' | 'kind' | 'sector'>): string {
  if (f.open24h) return 'H24';
  if (f.kind === 'HOSPITAL') return 'H24';
  if (f.sector === 'PUBLIC') return 'PUBLIC_DAY';
  if (f.kind === 'CLINIC') return 'CLINIC_EVENING';
  if (f.kind === 'PHARMACY') return 'PHARMACY_LATE';
  return 'PRIVATE_DAY';
}

function view(f: Facility) {
  return {
    id: f.id, name: f.name, kind: f.kind, typeLabel: f.typeLabel, sector: f.sector, governorate: f.governorate, city: f.city,
    address: f.address, phone: f.phone, bedCount: f.bedCount, open24h: f.open24h, hours: hoursOf(f), services: f.services,
  };
}

/**
 * The public health service directory: every registered hospital, health centre, clinic, pharmacy, laboratory
 * and imaging centre in the Kurdistan Region. Open to everyone, no sign-in, and holds no patient data.
 */
@ApiTags('directory')
@Controller('directory')
export class DirectoryController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get('stats')
  async stats() {
    const [groups, beds, staff, medicines] = await Promise.all([
      this.prisma.facility.groupBy({ by: ['kind', 'sector', 'governorate'], where: { active: true }, _count: true, _sum: { bedCount: true } }),
      this.prisma.facility.aggregate({ where: { active: true }, _sum: { bedCount: true } }),
      this.prisma.clinician.count({ where: { user: { status: 'ACTIVE' } } }),
      this.prisma.medicine.count({ where: { status: 'REGISTERED' } }),
    ]);
    const sum = (f: (g: (typeof groups)[number]) => boolean) => groups.filter(f).reduce((a, g) => a + g._count, 0);
    return {
      facilities: sum(() => true),
      hospitals: sum((g) => g.kind === 'HOSPITAL'),
      publicHospitals: sum((g) => g.kind === 'HOSPITAL' && g.sector === 'PUBLIC'),
      healthCentres: sum((g) => g.kind === 'HEALTH_CENTRE'),
      clinics: sum((g) => g.kind === 'CLINIC'),
      pharmacies: sum((g) => g.kind === 'PHARMACY'),
      labs: sum((g) => g.kind === 'LAB'),
      imaging: sum((g) => g.kind === 'IMAGING'),
      beds: beds._sum.bedCount ?? 0,
      staff,
      medicines,
      governorates: GOVERNORATES.map((gov) => ({
        governorate: gov,
        facilities: sum((g) => g.governorate === gov),
        hospitals: sum((g) => g.governorate === gov && g.kind === 'HOSPITAL'),
        pharmacies: sum((g) => g.governorate === gov && g.kind === 'PHARMACY'),
        beds: groups.filter((g) => g.governorate === gov).reduce((a, g) => a + (g._sum.bedCount ?? 0), 0),
      })),
    };
  }

  @Public()
  @Get()
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'kind', required: false, enum: KINDS })
  @ApiQuery({ name: 'governorate', required: false, enum: GOVERNORATES })
  @ApiQuery({ name: 'sector', required: false, enum: ['PUBLIC', 'PRIVATE'] })
  @ApiQuery({ name: 'service', required: false })
  @ApiQuery({ name: 'open24h', required: false })
  @ApiQuery({ name: 'page', required: false })
  async list(
    @Query('q') q?: string, @Query('kind') kind?: string, @Query('governorate') governorate?: string, @Query('sector') sector?: string,
    @Query('service') service?: string, @Query('open24h') open24h?: string, @Query('page') page?: string,
  ) {
    const where: Prisma.FacilityWhereInput = { active: true };
    if (kind && (KINDS as string[]).includes(kind)) where.kind = kind as FacilityKind;
    if (governorate && (GOVERNORATES as readonly string[]).includes(governorate)) where.governorate = governorate;
    if (sector === 'PUBLIC' || sector === 'PRIVATE') where.sector = sector;
    if (service && /^[A-Z_]{2,20}$/.test(service)) where.services = { has: service };
    if (open24h === 'true') where.open24h = true;
    const term = q?.trim().slice(0, 80);
    if (term) {
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } }, { city: { contains: term, mode: 'insensitive' } },
        { governorate: { contains: term, mode: 'insensitive' } }, { typeLabel: { contains: term, mode: 'insensitive' } },
        { address: { contains: term, mode: 'insensitive' } },
      ];
    }
    const p = Math.max(0, Math.min(200, Number.parseInt(page ?? '0', 10) || 0));
    const [total, rows] = await Promise.all([
      this.prisma.facility.count({ where }),
      this.prisma.facility.findMany({ where, orderBy: [{ kind: 'asc' }, { bedCount: { sort: 'desc', nulls: 'last' } }, { name: 'asc' }], skip: p * PAGE, take: PAGE }),
    ]);
    return { total, page: p, pageSize: PAGE, items: rows.map(view) };
  }

  @Public()
  @Get(':id')
  async one(@Param('id', ParseUUIDPipe) id: string) {
    const f = await this.prisma.facility.findUnique({ where: { id }, include: { _count: { select: { clinicians: true } } } });
    if (!f || !f.active) throw new NotFoundException();
    const nearby = await this.prisma.facility.findMany({ where: { active: true, city: f.city, id: { not: f.id } }, orderBy: [{ kind: 'asc' }, { name: 'asc' }], take: 6 });
    const bookable = await this.prisma.availabilitySlot.count({ where: { facilityId: f.id, status: 'OPEN', start: { gt: new Date() } } });
    return { ...view(f), licenceNumber: f.licenceNumber, staff: f._count.clinicians, bookable: bookable > 0, nearby: nearby.map(view) };
  }
}
