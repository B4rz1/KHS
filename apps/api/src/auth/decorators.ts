import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { AccountKind, AuthUser } from './auth.types';

export const IS_PUBLIC = 'khs:isPublic';
export const ACCOUNT_TYPES = 'khs:accountTypes';

/** Route needs no sign-in. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Route is only for these account types. Patients and clinicians never share routes by accident. */
export const AccountTypes = (...types: AccountKind[]) => SetMetadata(ACCOUNT_TYPES, types);
export const PatientOnly = () => AccountTypes('patient');
export const ClinicianOnly = () => AccountTypes('clinician');

export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthUser => {
  return ctx.switchToHttp().getRequest().user;
});

/** Client IP, for the audit log. */
export const ClientIp = createParamDecorator((_data: unknown, ctx: ExecutionContext): string | undefined => {
  const req = ctx.switchToHttp().getRequest();
  return req.ip;
});
