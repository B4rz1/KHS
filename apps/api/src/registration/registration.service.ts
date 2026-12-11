import { BadRequestException, ConflictException, Inject, Injectable, NotImplementedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomInt } from 'node:crypto';
import { ENV, type Env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService, normaliseIdentifier } from '../auth/auth.service';
import { AuditService } from '../audit/audit.service';
import type { RegisterDto } from './registration.dto';

interface ScannedDocument {
  documentType: 'NATIONAL_ID' | 'PASSPORT';
  number: string;
  fullName: string;
  dateOfBirth: string;
  sex: string;
  placeOfBirth: string;
  expiresOn: string;
  nationality: string;
}

const DEMO_PEOPLE = [
  { fullName: 'Shilan Ahmed', sex: 'Female', placeOfBirth: 'Sulaymaniyah' },
  { fullName: 'Dara Kamal', sex: 'Male', placeOfBirth: 'Duhok' },
  { fullName: 'Nask Omar', sex: 'Female', placeOfBirth: 'Erbil' },
  { fullName: 'Karwan Aziz', sex: 'Male', placeOfBirth: 'Halabja' },
];

@Injectable()
export class RegistrationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly auth: AuthService,
    private readonly audit: AuditService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  /**
   * Reads the document. Demo: returns a made-up person.
   * Later: on-device ID SDK (MRZ + NFC chip + selfie match) posts its signed result here.
   */
  async scan(documentType: 'NATIONAL_ID' | 'PASSPORT') {
    if (!this.env.demoMode) throw new NotImplementedException('Document scanning SDK not connected yet');
    const person = DEMO_PEOPLE[randomInt(DEMO_PEOPLE.length)]!;
    const year = 1960 + randomInt(45);
    const doc: ScannedDocument = {
      documentType,
      number: documentType === 'NATIONAL_ID' ? `${year}${String(randomInt(1e10)).padStart(10, '0')}` : `A${String(randomInt(1e8)).padStart(8, '0')}`,
      fullName: person.fullName,
      dateOfBirth: `${year}-${String(1 + randomInt(12)).padStart(2, '0')}-${String(1 + randomInt(28)).padStart(2, '0')}`,
      sex: person.sex,
      placeOfBirth: person.placeOfBirth,
      expiresOn: `${2029 + randomInt(4)}-0${1 + randomInt(9)}-01`,
      nationality: 'Iraqi',
    };
    // Signed so the locked details cannot be changed by the app before registering.
    const scanToken = await this.jwt.signAsync({ doc }, { secret: this.env.jwtSecret, expiresIn: 30 * 60, audience: 'khs-scan' });
    return { document: doc, scanToken };
  }

  private async nextKhsId(): Promise<string> {
    for (let i = 0; i < 5; i++) {
      const id = `KH-${randomInt(100000, 999999)}`;
      if (!(await this.prisma.patient.findUnique({ where: { khsId: id } }))) return id;
    }
    throw new ConflictException('Could not issue a KHS ID, try again');
  }

  async register(dto: RegisterDto, ip?: string) {
    let doc: ScannedDocument;
    try {
      ({ doc } = await this.jwt.verifyAsync<{ doc: ScannedDocument }>(dto.scanToken, { secret: this.env.jwtSecret, audience: 'khs-scan' }));
    } catch {
      throw new BadRequestException('Scan your document again');
    }
    const phone = normaliseIdentifier(dto.phone);
    const nationalId = doc.documentType === 'NATIONAL_ID' ? doc.number : null;
    const clash = await this.prisma.patient.findFirst({ where: { OR: [{ phone }, ...(nationalId ? [{ nationalIdNumber: nationalId }] : [])] } });
    if (clash) throw new ConflictException('There is already a KHS account for this document or phone number. Sign in instead.');

    const price = dto.plan === 'YEARLY' ? this.env.subscriptionYearlyIQD : this.env.subscriptionMonthlyIQD;
    const khsId = await this.nextKhsId();
    const now = new Date();
    const renewsOn = new Date(now);
    if (dto.plan === 'YEARLY') renewsOn.setUTCFullYear(renewsOn.getUTCFullYear() + 1);
    else renewsOn.setUTCMonth(renewsOn.getUTCMonth() + 1);

    const patient = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({ data: { accountType: 'PATIENT', phone } });
      const p = await tx.patient.create({
        data: {
          userId: user.id, khsId, fullName: doc.fullName, dateOfBirth: new Date(doc.dateOfBirth), sex: doc.sex,
          nationality: doc.nationality, nationalIdNumber: nationalId, placeOfBirth: doc.placeOfBirth,
          bloodType: dto.bloodType ?? null, address: dto.address ?? null, phone, emergencyContact: dto.emergencyContact ?? null,
          occupation: dto.occupation ?? null, preferredLanguage: dto.preferredLanguage,
          documents: {
            create: {
              type: doc.documentType, number: doc.number, printedName: doc.fullName, printedDateOfBirth: new Date(doc.dateOfBirth),
              expiresOn: new Date(doc.expiresOn), verificationStatus: this.env.demoMode ? 'VERIFIED' : 'PENDING', verifiedAt: this.env.demoMode ? now : null,
            },
          },
          consents: {
            create: [
              { kind: 'TERMS_PRIVACY_PERMANENT', granted: true, policyVersion: '1.0' },
              { kind: 'CLINICIANS_SEE_RECORD', granted: true, policyVersion: '1.0' },
              { kind: 'DOCUMENT_CORRECT', granted: true, policyVersion: '1.0' },
              { kind: 'ANONYMOUS_ANALYTICS', granted: dto.consentAnalytics, policyVersion: '1.0' },
            ],
          },
          subscription: { create: { plan: dto.plan, status: 'ACTIVE', startedAt: now, renewsOn } },
        },
      });
      const entries = [
        ...(dto.allergies ? dto.allergies.split(',').map((a) => ({ section: 'ALLERGIES' as const, title: a.trim(), meta: 'Reported by patient at sign-up' })) : []),
        ...(dto.chronicConditions ? dto.chronicConditions.split(',').map((c) => ({ section: 'PAST_MEDICAL' as const, title: c.trim(), meta: 'Reported by patient at sign-up', chip: 'Ongoing', tone: 'WARN' as const })) : []),
      ].filter((e) => e.title);
      if (entries.length) await tx.recordEntry.createMany({ data: entries.map((e) => ({ ...e, patientId: p.id })) });
      // Mock payment: the real flow sends the user to the gateway's hosted page first.
      await tx.payment.create({ data: { patientId: p.id, purpose: 'SUBSCRIPTION', amountIQD: price, status: 'PAID', paidAt: now, provider: 'mock' } });
      return p;
    });

    await this.audit.record({ actor: null, action: 'create', resource: 'patient', resourceId: patient.id, patientId: patient.id, ip });
    const tokens = await this.auth.issue(patient.userId!, 'patient', patient.id);
    return { khsId, ...tokens };
  }
}
