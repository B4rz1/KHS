import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ageOn, displayNationalId, displayPhone, initials } from '../common/format';
import type { UpdateProfileDto } from './patients.dto';

const SECTION_SUMMARY = ['ALLERGIES', 'PAST_MEDICAL', 'DRUG_HISTORY'] as const;

@Injectable()
export class PatientsService {
  constructor(private readonly prisma: PrismaService) {}

  private async summaryEntries(patientId: string) {
    return this.prisma.recordEntry.findMany({
      where: { patientId, section: { in: [...SECTION_SUMMARY] }, supersededBy: null },
      orderBy: [{ section: 'asc' }, { sortOrder: 'asc' }],
    });
  }

  async profile(patientId: string) {
    const p = await this.prisma.patient.findUnique({ where: { id: patientId } });
    if (!p) throw new NotFoundException();
    const entries = await this.summaryEntries(patientId);
    const allergies = entries.filter((e) => e.section === 'ALLERGIES' && e.title !== 'No known allergies');
    const conditions = entries.filter((e) => e.section === 'PAST_MEDICAL' && e.groupLabel !== 'Past illnesses' && e.chip !== 'Resolved');
    return {
      id: p.id,
      khsId: p.khsId,
      fullName: p.fullName,
      names: { en: p.fullName, ckb: p.fullNameCkb, kmr: p.fullNameKmr, ar: p.fullNameAr },
      initials: initials(p.fullName),
      dateOfBirth: p.dateOfBirth.toISOString().slice(0, 10),
      age: ageOn(p.dateOfBirth),
      sex: p.sex,
      nationalId: displayNationalId(p.nationalIdNumber),
      phone: displayPhone(p.phone),
      bloodType: p.bloodType,
      address: p.address,
      city: p.city,
      occupation: p.occupation,
      occupationVerified: p.occupationVerified,
      peshmergaGreetingOn: p.peshmergaGreetingOn,
      emergencyContact: p.emergencyContact,
      preferredLanguage: p.preferredLanguage,
      mainAllergy: allergies[0]?.title ?? null,
      allergies: allergies.map((a) => a.title),
      conditions: conditions.map((c) => c.title),
      locked: ['fullName', 'dateOfBirth', 'sex', 'nationalId', 'khsId'],
    };
  }

  async update(patientId: string, dto: UpdateProfileDto) {
    const phone = dto.phone?.replace(/[\s-]/g, '');
    await this.prisma.patient.update({ where: { id: patientId }, data: { ...dto, phone } });
    return this.profile(patientId);
  }

  async family(guardianId: string) {
    const links = await this.prisma.familyLink.findMany({
      where: { guardianId, verificationStatus: 'VERIFIED' },
      include: { child: true },
      orderBy: { child: { dateOfBirth: 'asc' } },
    });
    const me = await this.profile(guardianId);
    const children = await Promise.all(
      links.map(async (l) => {
        const c = await this.profile(l.childId);
        return { ...c, relationship: l.relationship };
      }),
    );
    return { me: { ...me, relationship: 'You' }, children };
  }

  async emergencyCard(patientId: string) {
    const p = await this.profile(patientId);
    const meds = await this.prisma.prescription.findMany({ where: { patientId, status: 'ACTIVE' }, orderBy: { createdAt: 'asc' } });
    const allergyEntries = await this.prisma.recordEntry.findMany({ where: { patientId, section: 'ALLERGIES', supersededBy: null }, orderBy: { sortOrder: 'asc' } });
    return {
      fullName: p.fullName,
      names: p.names,
      khsId: p.khsId,
      dateOfBirth: p.dateOfBirth,
      nationalId: p.nationalId,
      bloodType: p.bloodType,
      allergies: allergyEntries.filter((a) => a.title !== 'No known allergies').map((a) => ({ title: a.title, severity: a.chip })),
      conditions: p.conditions,
      medicines: meds.map((m) => m.medicationName),
      emergencyContact: p.emergencyContact,
      /** What the QR code holds: a KHS lookup reference, not health data. */
      qrPayload: `KHS:EMERGENCY:${p.khsId}`,
    };
  }

  async saveCookieChoices(patientId: string, preferences: boolean, statistics: boolean) {
    await this.prisma.consent.createMany({
      data: [
        { patientId, kind: 'COOKIES_PREFERENCES', granted: preferences, policyVersion: '1.0' },
        { patientId, kind: 'COOKIES_STATISTICS', granted: statistics, policyVersion: '1.0' },
      ],
    });
    return { preferences, statistics };
  }

  async consents(patientId: string) {
    return this.prisma.consent.findMany({ where: { patientId }, orderBy: { createdAt: 'desc' } });
  }

  /** "Download my data": everything KHS holds about the patient. */
  async export(patientId: string) {
    const [patient, record, appointments, prescriptions, consents, payments] = await Promise.all([
      this.prisma.patient.findUnique({ where: { id: patientId }, include: { documents: { select: { type: true, number: true, verificationStatus: true, verifiedAt: true } } } }),
      this.prisma.recordEntry.findMany({ where: { patientId } }),
      this.prisma.appointment.findMany({ where: { patientId }, include: { slot: true, facility: true } }),
      this.prisma.prescription.findMany({ where: { patientId } }),
      this.prisma.consent.findMany({ where: { patientId } }),
      this.prisma.payment.findMany({ where: { patientId }, select: { purpose: true, amountIQD: true, status: true, paidAt: true, cardBrand: true, cardLast4: true } }),
    ]);
    return { exportedAt: new Date().toISOString(), patient, record, appointments, prescriptions, consents, payments };
  }
}
