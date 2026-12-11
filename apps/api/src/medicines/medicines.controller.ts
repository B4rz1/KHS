import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ClientIp, ClinicianOnly, CurrentUser } from '../auth/decorators';
import type { AuthUser } from '../auth/auth.types';
import { StaffRoleGuard, StaffRoles } from '../staff/staff-role.guard';
import { MedicinesService } from './medicines.service';
import { AdjustStockDto, ReceiveStockDto } from './medicines.dto';

/** Medicine register lookups for anyone signed in (patients and staff). */
@ApiTags('medicines')
@ApiBearerAuth()
@Controller('medicines')
export class MedicinesController {
  constructor(private readonly svc: MedicinesService) {}

  @Get() search(@Query('q') q = '') { return this.svc.search(q); }

  @Get('verify')
  @ApiQuery({ name: 'registration', required: true }) @ApiQuery({ name: 'batch', required: false })
  verify(@Query('registration') registration = '', @Query('batch') batch?: string) { return this.svc.verify(registration, batch); }
}

@ApiTags('pharmacy')
@ApiBearerAuth()
@ClinicianOnly()
@StaffRoles('PHARMACIST')
@UseGuards(StaffRoleGuard)
@Controller('pharmacy/stock')
export class StockController {
  constructor(private readonly svc: MedicinesService) {}

  /** filter: all, low, expiring, recalled. */
  @Get() list(@CurrentUser() u: AuthUser, @Query('filter') filter = 'all', @Query('q') q = '') { return this.svc.stock(u.profileId, filter, q); }
  @Post() receive(@CurrentUser() u: AuthUser, @Body() dto: ReceiveStockDto, @ClientIp() ip?: string) { return this.svc.receive(u, dto, ip); }
  @Post(':id/adjust') @HttpCode(200) adjust(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: AdjustStockDto, @ClientIp() ip?: string) { return this.svc.adjust(u, id, dto, ip); }
}
