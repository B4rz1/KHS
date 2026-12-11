import { CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { ClinicianRole } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../auth/auth.types';

export const STAFF_ROLES = 'khs:staffRoles';
/** Only staff accounts with one of these roles may call the route (checked against the database on every call). */
export const StaffRoles = (...roles: ClinicianRole[]) => SetMetadata(STAFF_ROLES, roles);

/** Clinical staff: doctors and nurses. */
export const CLINICAL: ClinicianRole[] = ['DOCTOR', 'NURSE'];

@Injectable()
export class StaffRoleGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly prisma: PrismaService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const roles = this.reflector.getAllAndOverride<ClinicianRole[] | undefined>(STAFF_ROLES, [ctx.getHandler(), ctx.getClass()]);
    if (!roles?.length) return true;
    const user = ctx.switchToHttp().getRequest().user as AuthUser | undefined;
    if (!user || user.accountType !== 'clinician') throw new ForbiddenException('Wrong account type');
    const c = await this.prisma.clinician.findUnique({ where: { id: user.profileId }, select: { role: true } });
    if (!c || !roles.includes(c.role)) throw new ForbiddenException('Your role cannot use this part of KHS');
    return true;
  }
}

/** Short human-readable reference, e.g. LAB-482913. */
export function reference(prefix: string): string {
  return `${prefix}-${Math.floor(100000 + Math.random() * 900000)}`;
}

export const IRAQ_OFFSET_MS = 3 * 3600_000;
/** "11/12/2026" in Iraq time, for record entry meta lines. */
export function iraqDateLabel(d = new Date()): string {
  const l = new Date(d.getTime() + IRAQ_OFFSET_MS);
  return `${l.getUTCDate()}/${l.getUTCMonth() + 1}/${l.getUTCFullYear()}`;
}
