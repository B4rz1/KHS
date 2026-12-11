import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

/** Who a staff member is and where they work. */
@Injectable()
export class StaffService {
  constructor(private readonly prisma: PrismaService) {}

  async profile(clinicianId: string) {
    const c = await this.prisma.clinician.findUnique({ where: { id: clinicianId }, include: { facilities: { include: { facility: true } } } });
    if (!c) throw new NotFoundException();
    const primary = c.facilities.find((f) => f.isPrimary)?.facility ?? c.facilities[0]?.facility ?? null;
    return { clinician: c, facilityIds: c.facilities.map((f) => f.facilityId), primary };
  }
}
