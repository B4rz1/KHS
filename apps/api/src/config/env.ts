/** Reads and checks environment variables once at start-up. */
function bool(v: string | undefined, fallback: boolean): boolean {
  if (v === undefined || v === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(v.toLowerCase());
}

function int(v: string | undefined, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) && v !== '' && v !== undefined ? n : fallback;
}

export interface Env {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  jwtRefreshSecret: string;
  demoMode: boolean;
  demoOtpCode: string;
  corsOrigins: string[];
  webDistDir: string;
  subscriptionMonthlyIQD: number;
  subscriptionYearlyIQD: number;
  subscriptionGraceDays: number;
  emergencyNumber: string;
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const nodeEnv = source.NODE_ENV ?? 'development';
  const isProd = nodeEnv === 'production';
  const databaseUrl = source.DATABASE_URL ?? '';
  if (!databaseUrl) throw new Error('DATABASE_URL is not set. On Railway, add a PostgreSQL database and reference its DATABASE_URL.');

  const jwtSecret = source.JWT_SECRET ?? (isProd ? '' : 'dev-access-secret');
  const jwtRefreshSecret = source.JWT_REFRESH_SECRET ?? (isProd ? '' : 'dev-refresh-secret');
  if (!jwtSecret || !jwtRefreshSecret) throw new Error('JWT_SECRET and JWT_REFRESH_SECRET must be set in production.');

  return {
    nodeEnv,
    port: int(source.PORT, 3000),
    databaseUrl,
    jwtSecret,
    jwtRefreshSecret,
    demoMode: bool(source.DEMO_MODE, true),
    demoOtpCode: source.DEMO_OTP_CODE || '123456',
    corsOrigins: (source.CORS_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean),
    webDistDir: source.WEB_DIST_DIR ?? '',
    subscriptionMonthlyIQD: int(source.SUBSCRIPTION_MONTHLY_IQD, 500),
    subscriptionYearlyIQD: int(source.SUBSCRIPTION_YEARLY_IQD, 5000),
    subscriptionGraceDays: int(source.SUBSCRIPTION_GRACE_DAYS, 7),
    emergencyNumber: source.EMERGENCY_NUMBER || '122',
  };
}

export const ENV = Symbol('ENV');
