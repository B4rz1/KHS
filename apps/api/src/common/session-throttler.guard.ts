import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/**
 * Rate limits per signed-in session rather than per network address. Whole hospitals sit behind
 * one internet address, so counting by address would make busy staff block each other. Requests
 * without a session (sign-in, registration, the public directory) are still counted by address.
 */
@Injectable()
export class SessionThrottlerGuard extends ThrottlerGuard {
  protected override async getTracker(req: Record<string, unknown>): Promise<string> {
    const auth = (req.headers as Record<string, string | undefined> | undefined)?.authorization;
    if (auth?.startsWith('Bearer ')) return `s:${createHash('sha256').update(auth.slice(7)).digest('hex').slice(0, 32)}`;
    return `ip:${String(req.ip ?? '')}`;
  }
}
