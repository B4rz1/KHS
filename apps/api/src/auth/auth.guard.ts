import { CanActivate, ExecutionContext, ForbiddenException, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ENV, type Env } from '../config/env';
import { ACCOUNT_TYPES, IS_PUBLIC } from './decorators';
import type { AccessTokenPayload, AccountKind, AuthUser } from './auth.types';

/**
 * Global guard: every route needs a valid access token unless marked @Public().
 * Routes marked @PatientOnly() / @ClinicianOnly() also check the account type.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const targets = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true;

    const req = ctx.switchToHttp().getRequest();
    const header: string | undefined = req.headers?.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
    if (!token) throw new UnauthorizedException('Sign in required');

    let payload: AccessTokenPayload;
    try {
      payload = await this.jwt.verifyAsync<AccessTokenPayload>(token, { secret: this.env.jwtSecret });
    } catch {
      throw new UnauthorizedException('Session expired');
    }
    const user: AuthUser = { userId: payload.sub, accountType: payload.typ, profileId: payload.pid };
    req.user = user;

    const allowed = this.reflector.getAllAndOverride<AccountKind[] | undefined>(ACCOUNT_TYPES, targets);
    if (allowed && !allowed.includes(user.accountType)) throw new ForbiddenException('Wrong account type for this action');
    return true;
  }
}
