import { Global, Module } from '@nestjs/common';
import { StaffRoleGuard } from './staff-role.guard';
import { StaffService } from './staff.service';
import { StaffController } from './staff.controller';

@Global()
@Module({ controllers: [StaffController], providers: [StaffService, StaffRoleGuard], exports: [StaffService, StaffRoleGuard] })
export class StaffModule {}
