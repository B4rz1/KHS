import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ClientIp, ClinicianOnly, CurrentUser } from '../auth/decorators';
import type { AuthUser } from '../auth/auth.types';
import { StaffRoleGuard, StaffRoles } from '../staff/staff-role.guard';
import { BatchDto, MedicineDto, MedicineStatusDto } from '../medicines/medicines.dto';
import { NOTIFIABLE } from '../orders/orders.dto';
import { MinistryService } from './ministry.service';
import { VitalsService } from '../vitals/vitals.service';
import { ActiveDto, FacilityDto, GOVERNORATES, StaffDto } from './ministry.dto';

type U = AuthUser;
const id = () => Param('id', ParseUUIDPipe);

@ApiTags('ministry')
@ApiBearerAuth()
@ClinicianOnly()
@StaffRoles('MINISTRY')
@UseGuards(StaffRoleGuard)
@Controller('ministry')
export class MinistryController {
  constructor(private readonly svc: MinistryService, private readonly vitals: VitalsService) {}

  @Get('vaccination') vaccination(@Query('governorate') governorate?: string) { return this.vitals.coverage({ governorate }); }
  @Get('trends') trends(@Query('governorate') governorate?: string) { return this.svc.trends(governorate); }

  @Get('reference') reference() { return { governorates: GOVERNORATES, diseases: NOTIFIABLE }; }
  @Get('overview') overview(@Query('governorate') g?: string) { return this.svc.overview(g); }

  @Get('facilities') facilities(@Query('governorate') governorate?: string, @Query('kind') kind?: string, @Query('sector') sector?: string, @Query('q') q?: string) { return this.svc.facilities({ governorate, kind, sector, q }); }
  @Post('facilities') createFacility(@CurrentUser() u: U, @Body() dto: FacilityDto, @ClientIp() ip?: string) { return this.svc.createFacility(u, dto, ip); }
  @Post('facilities/:id/active') @HttpCode(200) facilityActive(@CurrentUser() u: U, @id() i: string, @Body() dto: ActiveDto, @ClientIp() ip?: string) { return this.svc.setFacilityActive(u, i, dto.active, ip); }

  @Get('staff') staff(@Query('q') q = '', @Query('facilityId') facilityId?: string) { return this.svc.staff(q, facilityId); }
  @Post('staff') createStaff(@CurrentUser() u: U, @Body() dto: StaffDto, @ClientIp() ip?: string) { return this.svc.createStaff(u, dto, ip); }
  @Post('staff/:id/active') @HttpCode(200) staffActive(@CurrentUser() u: U, @id() i: string, @Body() dto: ActiveDto, @ClientIp() ip?: string) { return this.svc.setStaffActive(u, i, dto.active, ip); }

  @Get('medicines') medicines(@Query('q') q = '', @Query('status') status?: string) { return this.svc.medicines(q, status); }
  @Post('medicines') createMedicine(@CurrentUser() u: U, @Body() dto: MedicineDto, @ClientIp() ip?: string) { return this.svc.createMedicine(u, dto, ip); }
  @Post('medicines/:id/batches') addBatch(@CurrentUser() u: U, @id() i: string, @Body() dto: BatchDto, @ClientIp() ip?: string) { return this.svc.addBatch(u, i, dto, ip); }
  @Post('medicines/:id/status') @HttpCode(200) medicineStatus(@CurrentUser() u: U, @id() i: string, @Body() dto: MedicineStatusDto, @ClientIp() ip?: string) { return this.svc.setMedicineStatus(u, i, dto, ip); }

  @Get('notifications') notifications(@CurrentUser() u: U, @Query('disease') disease?: string, @Query('governorate') governorate?: string) { return this.svc.notifications(u, disease, governorate); }
}
