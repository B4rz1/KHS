import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ClinicianOnly, CurrentUser } from '../auth/decorators';
import type { AuthUser } from '../auth/auth.types';
import { StaffService } from './staff.service';

@ApiTags('staff')
@ApiBearerAuth()
@ClinicianOnly()
@Controller('staff')
export class StaffController {
  constructor(private readonly staff: StaffService) {}

  /** Any staff member: who am I, which role, which facility. The apps use the role to open the right portal. */
  @Get('me')
  async me(@CurrentUser() u: AuthUser) {
    const { clinician: c, primary } = await this.staff.profile(u.profileId);
    return { id: c.id, fullName: c.fullName, role: c.role, specialty: c.specialty, licenceNumber: c.licenceNumber, facility: primary ? { id: primary.id, name: primary.name, city: primary.city, kind: primary.kind } : null };
  }
}
