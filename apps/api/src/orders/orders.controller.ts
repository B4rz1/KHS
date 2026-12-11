import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ClientIp, ClinicianOnly, CurrentUser } from '../auth/decorators';
import type { AuthUser } from '../auth/auth.types';
import { CLINICAL, StaffRoleGuard, StaffRoles } from '../staff/staff-role.guard';
import { DiseaseNotificationDto, ImagingOrderDto, LabOrderDto, NOTIFIABLE, PrescribeDto, ReferralDecisionDto, ReferralDto } from './orders.dto';
import { OrdersService } from './orders.service';

@ApiTags('clinician orders')
@ApiBearerAuth()
@ClinicianOnly()
@StaffRoles(...CLINICAL)
@UseGuards(StaffRoleGuard)
@Controller('clinician')
export class OrdersController {
  constructor(private readonly svc: OrdersService) {}

  @Get('directory')
  directory(@Query('kind') kind = 'hospital') {
    return this.svc.directory(kind);
  }

  @Get('patients/:id/orders')
  orders(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.svc.patientOrders(u, id);
  }

  @Post('patients/:id/prescriptions')
  @StaffRoles('DOCTOR')
  prescribe(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: PrescribeDto, @ClientIp() ip?: string) {
    return this.svc.prescribe(u, id, dto, ip);
  }

  @Post('patients/:id/imaging-orders')
  @StaffRoles('DOCTOR')
  orderImaging(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ImagingOrderDto, @ClientIp() ip?: string) {
    return this.svc.orderImaging(u, id, dto, ip);
  }

  @Get('notifiable-diseases')
  notifiable() {
    return NOTIFIABLE;
  }

  @Post('patients/:id/disease-notifications')
  notify(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: DiseaseNotificationDto, @ClientIp() ip?: string) {
    return this.svc.notifyDisease(u, id, dto, ip);
  }

  @Post('patients/:id/lab-orders')
  @StaffRoles('DOCTOR')
  orderLab(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: LabOrderDto, @ClientIp() ip?: string) {
    return this.svc.orderLab(u, id, dto, ip);
  }

  @Post('patients/:id/referrals')
  @StaffRoles('DOCTOR')
  refer(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReferralDto, @ClientIp() ip?: string) {
    return this.svc.refer(u, id, dto, ip);
  }

  /** Referrals to my hospital or clinic. status: open, done, all. */
  @Get('referrals')
  referrals(@CurrentUser() u: AuthUser, @Query('status') status = 'open') {
    return this.svc.incomingReferrals(u.profileId, status);
  }

  @Post('referrals/:id/decide')
  @StaffRoles('DOCTOR')
  @HttpCode(200)
  decide(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReferralDecisionDto, @ClientIp() ip?: string) {
    return this.svc.decideReferral(u, id, dto, ip);
  }
}
