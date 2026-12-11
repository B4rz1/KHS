import { BadRequestException, ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { StaffService } from '../staff/staff.service';
import { ClinicianService } from '../clinician/clinician.service';
import type { AuthUser } from '../auth/auth.types';
import { EPI, flag, OBS, scheduleFor, VACCINE_NAME } from './schedule';

const TREND = ['BP_SYS', 'BP_DIA', 'WEIGHT', 'GLUCOSE', 'HBA1C', 'PULSE', 'CHOLESTEROL'];

/** Health measurements (vital signs, blood sugar, weight) and childhood vaccinations. */
@Injectable()
export class VitalsService {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService, private readonly staff: StaffService, private readonly clinician: ClinicianService) {}

  /** Latest value of each measurement with a flag, recent series for trend charts, BMI and the vaccination picture. */
  async summary(patientId: string) {
    const [p, obs, imms] = await Promise.all([
      this.prisma.patient.findUniqueOrThrow({ where: { id: patientId } }),
      this.prisma.observation.findMany({ where: { patientId }, include: { facility: true }, orderBy: { takenAt: 'desc' }, take: 400 }),
      this.prisma.immunisation.findMany({ where: { patientId }, include: { facility: true }, orderBy: { givenAt: 'asc' } }),
    ]);
    const latest: Record<string, { value: number; unit: string; takenAt: Date; flag: string; place: string | null }> = {};
    const series: Record<string, { value: number; takenAt: Date }[]> = {};
    for (const o of obs) {
      if (!latest[o.code]) latest[o.code] = { value: o.value, unit: o.unit, takenAt: o.takenAt, flag: flag(o.code, o.value), place: o.facility?.name ?? null };
      if (TREND.includes(o.code)) (series[o.code] ??= []).push({ value: o.value, takenAt: o.takenAt });
    }
    for (const k of Object.keys(series)) series[k] = series[k]!.slice(0, 12).reverse();
    const w = latest.WEIGHT?.value, h = latest.HEIGHT?.value;
    const bmi = w && h ? Math.round((w / (h / 100) ** 2) * 10) / 10 : null;
    const schedule = scheduleFor(p.dateOfBirth, imms.map((i) => ({ vaccine: i.vaccine, dose: i.dose, givenAt: i.givenAt, facility: i.facility?.name ?? null, batchNo: i.batchNo })));
    const other = imms.filter((i) => !EPI.some((d) => d.vaccine === i.vaccine && d.dose === i.dose)).map((i) => ({ vaccine: i.vaccine, name: VACCINE_NAME[i.vaccine] ?? i.vaccine, dose: i.dose, givenAt: i.givenAt, facility: i.facility?.name ?? null }));
    return {
      latest, series, bmi, bmiFlag: bmi === null ? null : bmi >= 30 ? 'HIGH' : bmi >= 25 ? 'BORDERLINE' : bmi < 18.5 ? 'LOW' : 'NORMAL',
      vaccinations: { ...schedule, other },
      ranges: OBS,
    };
  }

  private async requireCare(user: AuthUser, patientId: string) {
    if (!(await this.clinician.hasCareRelationship(user, patientId))) throw new ForbiddenException({ code: 'NEEDS_BREAK_GLASS', message: 'You have no care relationship with this patient.' });
  }

  async clinicianSummary(user: AuthUser, patientId: string) {
    await this.requireCare(user, patientId);
    await this.audit.record({ actor: user, action: 'read', resource: 'observations', patientId });
    return this.summary(patientId);
  }

  async record(user: AuthUser, patientId: string, values: Record<string, number>, ip?: string) {
    await this.requireCare(user, patientId);
    const entries = Object.entries(values).filter(([, v]) => v !== null && v !== undefined && !Number.isNaN(Number(v)));
    if (!entries.length) throw new BadRequestException('Enter at least one measurement');
    for (const [code, v] of entries) {
      const o = OBS[code];
      if (!o) throw new BadRequestException(`Unknown measurement ${code}`);
      if (v < o.min || v > o.max) throw new BadRequestException(`${o.label} must be between ${o.min} and ${o.max} ${o.unit}`);
    }
    const { primary } = await this.staff.profile(user.profileId);
    const takenAt = new Date();
    await this.prisma.observation.createMany({ data: entries.map(([code, v]) => ({ patientId, code, value: Number(v), unit: OBS[code]!.unit, takenAt, facilityId: primary?.id ?? null, clinicianId: user.profileId })) });
    await this.audit.record({ actor: user, action: 'observe', resource: 'observations', patientId, ip });
    return { saved: entries.length };
  }

  async immunise(user: AuthUser, patientId: string, dto: { vaccine: string; dose: number; batchNo?: string; givenOn?: string }, ip?: string) {
    await this.requireCare(user, patientId);
    if (!VACCINE_NAME[dto.vaccine]) throw new BadRequestException('Unknown vaccine');
    const exists = await this.prisma.immunisation.findUnique({ where: { patientId_vaccine_dose: { patientId, vaccine: dto.vaccine, dose: dto.dose } } });
    if (exists) throw new ConflictException('This dose is already recorded');
    const givenAt = dto.givenOn ? new Date(`${dto.givenOn}T12:00:00.000Z`) : new Date();
    if (givenAt.getTime() > Date.now() + 86400_000) throw new BadRequestException('The date cannot be in the future');
    const { primary } = await this.staff.profile(user.profileId);
    const i = await this.prisma.immunisation.create({ data: { patientId, vaccine: dto.vaccine, dose: dto.dose, givenAt, batchNo: dto.batchNo?.trim() || null, facilityId: primary?.id ?? null, clinicianId: user.profileId } });
    await this.audit.record({ actor: user, action: 'immunise', resource: 'immunisation', resourceId: i.id, patientId, ip });
    return { id: i.id };
  }

  /** Coverage for the Ministry: children under 7 who are up to date, have a dose due, or are overdue. */
  async coverage(where: { governorate?: string } = {}) {
    const since = new Date(Date.now() - 7 * 365 * 86400_000);
    const kids = await this.prisma.patient.findMany({
      where: { dateOfBirth: { gte: since }, ...(where.governorate ? { governorate: where.governorate } : {}) },
      select: { dateOfBirth: true, immunisations: { select: { vaccine: true, dose: true, givenAt: true } } },
      take: 20000,
    });
    let upToDate = 0, due = 0, overdue = 0;
    const missed: Record<string, number> = {};
    for (const k of kids) {
      const s = scheduleFor(k.dateOfBirth, k.immunisations);
      if (s.counts.overdue) { overdue++; for (const d of s.doses) if (d.status === 'OVERDUE') missed[d.vaccine] = (missed[d.vaccine] ?? 0) + 1; }
      else if (s.counts.due) due++;
      else upToDate++;
    }
    return { children: kids.length, upToDate, due, overdue, missed: Object.entries(missed).map(([vaccine, n]) => ({ vaccine, name: VACCINE_NAME[vaccine] ?? vaccine, children: n })).sort((a, b) => b.children - a.children) };
  }
}
