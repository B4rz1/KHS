import { createParamDecorator, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../auth/auth.types';

/** Header a parent sends to act for a linked child: X-KHS-Acting-For: <child patient id>. */
export const ACTING_FOR_HEADER = 'x-khs-acting-for';

export const ActingFor = createParamDecorator((_d: unknown, ctx: ExecutionContext): string | undefined => {
  const v = ctx.switchToHttp().getRequest().headers?.[ACTING_FOR_HEADER];
  return typeof v === 'string' && v.length > 0 ? v : undefined;
});

/** Works out whose record a patient request is about: their own, or a verified linked child's. */
@Injectable()
export class PatientContext {
  constructor(private readonly prisma: PrismaService) {}

  async resolve(user: AuthUser, actingFor?: string): Promise<string> {
    if (user.accountType !== 'patient') throw new ForbiddenException('Patients only');
    if (!actingFor || actingFor === user.profileId) return user.profileId;
    const link = await this.prisma.familyLink.findUnique({
      where: { guardianId_childId: { guardianId: user.profileId, childId: actingFor } },
    });
    const valid = link && link.verificationStatus === 'VERIFIED' && (!link.endsAt || link.endsAt > new Date());
    if (!valid) throw new ForbiddenException('You cannot manage this account');
    return actingFor;
  }
}
