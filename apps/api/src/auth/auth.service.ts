import { Inject, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ENV, type Env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { randomDigits, randomToken, sha256, verifyPassword, verifyTotp } from './crypto.util';
import type { AccessTokenPayload, AccountKind } from './auth.types';

const ACCESS_TTL_SECONDS = 15 * 60;
const REFRESH_TTL_DAYS = 30;
const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

export interface Tokens {
  accessToken: string;
  refreshToken: string;
  accountType: AccountKind;
  expiresIn: number;
}

/** Normalise "+964 750 000 0001", "0750..." and ID numbers with spaces. */
export function normaliseIdentifier(raw: string): string {
  const v = raw.replace(/[\s-]/g, '');
  if (/^0\d{10}$/.test(v)) return '+964' + v.slice(1);
  if (/^964\d{10}$/.test(v)) return '+' + v;
  return v;
}

@Injectable()
export class AuthService {
  private readonly log = new Logger('Auth');

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly audit: AuditService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  /** Phone and national ID are stored normalised (no spaces), so this is an indexed lookup. */
  private findPatientByIdentifier(identifier: string) {
    const id = normaliseIdentifier(identifier);
    return this.prisma.patient.findFirst({
      where: { userId: { not: null }, OR: [{ phone: id }, { nationalIdNumber: id }] },
      select: { id: true, userId: true },
    });
  }

  /** Step 1 of patient sign-in: send an SMS code. Same answer whether or not the account exists. */
  async requestPatientOtp(identifier: string): Promise<{ sent: true; demoCode?: string }> {
    const id = normaliseIdentifier(identifier);
    const code = this.env.demoMode ? this.env.demoOtpCode : randomDigits(6);
    await this.prisma.otpChallenge.create({
      data: { identifier: id, codeHash: sha256(code), expiresAt: new Date(Date.now() + OTP_TTL_MS) },
    });
    if (this.env.demoMode) return { sent: true, demoCode: code };
    // TODO(phase 1): send through the local SMS provider (SMS_PROVIDER). Never log the code.
    this.log.warn('SMS provider not configured; code not sent');
    return { sent: true };
  }

  async verifyPatientOtp(identifier: string, code: string, ip?: string): Promise<Tokens> {
    const id = normaliseIdentifier(identifier);
    const challenge = await this.prisma.otpChallenge.findFirst({
      where: { identifier: id, consumedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
    if (!challenge || challenge.attempts >= OTP_MAX_ATTEMPTS) throw new UnauthorizedException('Code expired. Ask for a new one.');
    if (challenge.codeHash !== sha256(code)) {
      await this.prisma.otpChallenge.update({ where: { id: challenge.id }, data: { attempts: { increment: 1 } } });
      throw new UnauthorizedException('Wrong code');
    }
    const patient = await this.findPatientByIdentifier(identifier);
    if (!patient?.userId) throw new UnauthorizedException('No KHS account for these details');
    await this.prisma.otpChallenge.update({ where: { id: challenge.id }, data: { consumedAt: new Date() } });
    await this.prisma.user.update({ where: { id: patient.userId }, data: { lastLoginAt: new Date() } });
    const tokens = await this.issue(patient.userId, 'patient', patient.id);
    await this.audit.record({ actor: { userId: patient.userId, accountType: 'patient', profileId: patient.id }, action: 'login', resource: 'session', ip });
    return tokens;
  }

  async clinicianLogin(licenceNumber: string, password: string, code: string, ip?: string): Promise<Tokens> {
    const clinician = await this.prisma.clinician.findUnique({
      where: { licenceNumber: licenceNumber.trim().toUpperCase() },
      include: { user: true },
    });
    const ok =
      !!clinician &&
      clinician.user.accountType === 'CLINICIAN' &&
      clinician.user.status === 'ACTIVE' &&
      verifyPassword(password, clinician.user.passwordHash) &&
      (verifyTotp(clinician.user.totpSecret, code) || (this.env.demoMode && code === this.env.demoOtpCode));
    if (!ok || !clinician) throw new UnauthorizedException('These details did not match');
    await this.prisma.user.update({ where: { id: clinician.userId }, data: { lastLoginAt: new Date() } });
    const tokens = await this.issue(clinician.userId, 'clinician', clinician.id);
    await this.audit.record({ actor: { userId: clinician.userId, accountType: 'clinician', profileId: clinician.id }, action: 'login', resource: 'session', ip });
    return tokens;
  }

  async issue(userId: string, typ: AccountKind, profileId: string): Promise<Tokens> {
    const payload: AccessTokenPayload = { sub: userId, typ, pid: profileId };
    const accessToken = await this.jwt.signAsync(payload, { secret: this.env.jwtSecret, expiresIn: ACCESS_TTL_SECONDS });
    const refreshToken = randomToken();
    await this.prisma.refreshToken.create({
      data: { userId, tokenHash: sha256(refreshToken), expiresAt: new Date(Date.now() + REFRESH_TTL_DAYS * 86400_000) },
    });
    return { accessToken, refreshToken, accountType: typ, expiresIn: ACCESS_TTL_SECONDS };
  }

  /** Rotates the refresh token: the old one stops working. */
  async refresh(refreshToken: string): Promise<Tokens> {
    const row = await this.prisma.refreshToken.findUnique({ where: { tokenHash: sha256(refreshToken) } });
    if (!row || row.revokedAt || row.expiresAt < new Date()) throw new UnauthorizedException('Sign in again');
    await this.prisma.refreshToken.update({ where: { id: row.id }, data: { revokedAt: new Date() } });
    const user = await this.prisma.user.findUnique({ where: { id: row.userId }, include: { patient: true, clinician: true } });
    if (!user || user.status !== 'ACTIVE') throw new UnauthorizedException('Sign in again');
    if (user.accountType === 'PATIENT' && user.patient) return this.issue(user.id, 'patient', user.patient.id);
    if (user.accountType === 'CLINICIAN' && user.clinician) return this.issue(user.id, 'clinician', user.clinician.id);
    throw new UnauthorizedException('Sign in again');
  }

  async logout(refreshToken: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({ where: { tokenHash: sha256(refreshToken), revokedAt: null }, data: { revokedAt: new Date() } });
  }
}
