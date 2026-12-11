/**
 * Loads the made-up demo data from the designs (docs/KHS-handoff.md section 8).
 * Safe to run on every deploy: it does nothing if the demo patient exists.
 *   node dist/prisma/seed.js            seed if empty
 *   node dist/prisma/seed.js --reset    wipe all data and seed again (never on real data)
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, type FacilityKind, type Prisma, type RecordSection, type ServiceType, type Tone } from '../src/generated/prisma/client';
import { hashPassword } from '../src/auth/crypto.util';
import { EPI } from '../src/vitals/schedule';
import { DIRECTORY, EXISTING_SERVICES } from './directory-data';
import {
  CLINIC_MESSAGES, CLINIC_PATIENTS, CLINIC_SCHEDULE, CONVERSATIONS, FACILITIES, MEDICINES, RECORD_ENTRIES, RX_REQUESTS,
} from './demo-data';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const IRAQ_OFFSET_MS = 3 * 3600_000;
const DEMO_PASSWORD = 'khs-demo';
/** Base32 secret for the demo clinicians' authenticator app. */
const DEMO_TOTP_SECRET = 'JBSWY3DPEHPK3PXP';

/** Today's date at 00:00 Iraq time, as a UTC instant. */
function iraqMidnight(offsetDays = 0): Date {
  const nowIraq = new Date(Date.now() + IRAQ_OFFSET_MS);
  const midnightIraq = Date.UTC(nowIraq.getUTCFullYear(), nowIraq.getUTCMonth(), nowIraq.getUTCDate() + offsetDays);
  return new Date(midnightIraq - IRAQ_OFFSET_MS);
}

function at(day: Date, hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(day.getTime() + (h! * 60 + m!) * 60_000);
}

function iraqWeekday(d: Date): number {
  return new Date(d.getTime() + IRAQ_OFFSET_MS).getUTCDay();
}

/** The next `count` working days (Sunday to Thursday), starting today. */
function workingDays(count: number): Date[] {
  const out: Date[] = [];
  for (let i = 0; out.length < count; i++) {
    const d = iraqMidnight(i);
    if (iraqWeekday(d) <= 4) out.push(d);
  }
  return out;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "Yesterday, 16:40", "Today, 09:12", "Mon, 14:02" -> a recent instant. */
function parseWhen(text: string): Date {
  const [dayPart, time = '09:00'] = text.split(', ');
  let day = iraqMidnight(0);
  if (dayPart === 'Yesterday') day = iraqMidnight(-1);
  else if (dayPart && WEEKDAYS.includes(dayPart)) {
    const want = WEEKDAYS.indexOf(dayPart);
    for (let i = 1; i <= 7; i++) {
      const d = iraqMidnight(-i);
      if (iraqWeekday(d) === want) { day = d; break; }
    }
  }
  return at(day, time);
}

/** "12/11/2026" -> Date */
function dmy(text: string): Date {
  const m = text.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (!m) return new Date();
  return new Date(Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1]), 9 - 3));
}

function kindOf(ptype: string): FacilityKind {
  if (ptype === 'Hospital') return 'HOSPITAL';
  if (ptype === 'Health centre') return 'HEALTH_CENTRE';
  return 'CLINIC';
}

const SECTION_BY_NAME: Record<string, RecordSection> = {
  VISITS: 'VISITS', PAST_MEDICAL: 'PAST_MEDICAL', PAST_SURGICAL: 'PAST_SURGICAL', DRUG_HISTORY: 'DRUG_HISTORY',
  ALLERGIES: 'ALLERGIES', SOCIAL: 'SOCIAL', FAMILY: 'FAMILY', LAB_RESULTS: 'LAB_RESULTS',
  INVESTIGATIONS: 'INVESTIGATIONS', IMAGING: 'IMAGING', VACCINATIONS: 'VACCINATIONS', DOCUMENTS: 'DOCUMENTS',
};

/** Patient-facing times per weekday (from the booking design). */
const DAY_TIMES: string[][] = [
  ['08:40', '09:20', '11:00', '14:10', '16:30'],
  ['08:50', '10:40', '12:10', '16:00'],
  ['10:10', '12:30', '15:50'],
  ['08:30', '09:00', '09:30', '13:40', '17:10', '17:40'],
  ['11:20', '14:00'],
];
/** Clinician availability grid (from the clinician design). */
const GRID_TIMES = ['08:30', '08:50', '09:00', '09:20', '09:40', '10:00', '10:20', '10:40', '11:00', '11:20', '11:40', '12:00'];

const PRIVATE_FEES: Record<ServiceType, number> = { GENERAL: 25000, SPECIALIST: 40000, LAB_TEST: 15000, IMAGING: 50000, VIDEO: 20000 };

async function reset() {
  // Children first.
  await prisma.auditEvent.deleteMany();
  await prisma.observation.deleteMany();
  await prisma.immunisation.deleteMany();
  await prisma.diseaseNotification.deleteMany();
  await prisma.stockItem.deleteMany();
  await prisma.medicineBatch.deleteMany();
  await prisma.medicine.deleteMany();
  await prisma.edVisit.deleteMany();
  await prisma.admission.deleteMany();
  await prisma.bed.deleteMany();
  await prisma.ward.deleteMany();
  await prisma.imagingOrder.deleteMany();
  await prisma.labOrder.deleteMany();
  await prisma.referral.deleteMany();
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.prescriptionRequestItem.deleteMany();
  await prisma.prescriptionRequest.deleteMany();
  await prisma.prescription.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.availabilitySlot.deleteMany();
  await prisma.recordEntry.deleteMany();
  await prisma.consent.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.savedCard.deleteMany();
  await prisma.familyLink.deleteMany();
  await prisma.identityDocument.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.clinicianFacility.deleteMany();
  await prisma.clinician.deleteMany();
  await prisma.facility.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.otpChallenge.deleteMany();
  await prisma.user.deleteMany();
}

/**
 * First Ministry of Health account for a real deployment, from environment variables
 * (ADMIN_LICENCE, ADMIN_PASSWORD, ADMIN_TOTP_SECRET, optional ADMIN_NAME). Created once; never overwritten.
 */
async function bootstrapAdmin() {
  const licence = process.env.ADMIN_LICENCE?.trim().toUpperCase();
  const password = process.env.ADMIN_PASSWORD;
  const totp = process.env.ADMIN_TOTP_SECRET?.replace(/\s+/g, '').toUpperCase();
  if (!licence || !password || !totp) return;
  if (password.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters');
  if (!/^[A-Z2-7]{16,}$/.test(totp)) throw new Error('ADMIN_TOTP_SECRET must be a base32 authenticator key (16 or more characters A-Z, 2-7)');
  if (await prisma.clinician.findUnique({ where: { licenceNumber: licence } })) return;
  const user = await prisma.user.create({ data: { accountType: 'CLINICIAN', passwordHash: hashPassword(password), totpSecret: totp } });
  await prisma.clinician.create({ data: { userId: user.id, fullName: process.env.ADMIN_NAME?.trim() || 'Ministry of Health administrator', licenceNumber: licence, role: 'MINISTRY' } });
  console.log(`Ministry administrator account ${licence} created.`);
}

async function main() {
  await bootstrapAdmin();
  const doReset = process.argv.includes('--reset');
  if (process.env.DEMO_MODE === 'false' && !doReset) {
    console.log('DEMO_MODE is false: no demo data is seeded.');
    return;
  }
  if (doReset) {
    if (process.env.DEMO_MODE === 'false') throw new Error('Refusing to reset: DEMO_MODE is false');
    await reset();
  } else if (await prisma.patient.findUnique({ where: { khsId: 'KH-100234' } })) {
    console.log('Demo data already present.');
    await seedPortals();
    await seedNational();
    await seedHealth();
    await seedDirectory();
    return;
  }
  await seedBase();
  await seedPortals();
  await seedNational();
  await seedHealth();
  await seedDirectory();
}

async function seedBase() {

  // ---------- Facilities ----------
  const fac: Record<string, string> = {};
  for (const f of FACILITIES) {
    const row = await prisma.facility.create({
      data: {
        slug: f.id, name: f.name, kind: kindOf(f.ptype), typeLabel: f.ptype,
        sector: f.sector === 'Public' ? 'PUBLIC' : 'PRIVATE', city: f.city, governorate: f.city,
      },
    });
    fac[f.id] = row.id;
  }
  const shifa = await prisma.facility.create({
    data: { slug: 'shifa', name: 'Shifa Pharmacy', kind: 'PHARMACY', typeLabel: 'Pharmacy', sector: 'PRIVATE', city: 'Erbil', governorate: 'Erbil', address: '60 Metre Street, Erbil' },
  });

  // ---------- Clinicians ----------
  const passwordHash = hashPassword(DEMO_PASSWORD);
  async function clinician(fullName: string, licenceNumber: string, role: 'DOCTOR' | 'NURSE', specialty: string | null, facilitySlug: string) {
    const user = await prisma.user.create({ data: { accountType: 'CLINICIAN', passwordHash, totpSecret: DEMO_TOTP_SECRET } });
    return prisma.clinician.create({
      data: {
        userId: user.id, fullName, licenceNumber, role, specialty,
        facilities: { create: { facilityId: fac[facilitySlug]!, isPrimary: true } },
      },
    });
  }
  const drBarz = await clinician('Dr Barz Luqman', 'KRG-MD-20417', 'DOCTOR', 'General practice', 'ronaki');
  const drHemin = await clinician('Dr Hemin Karim', 'KRG-MD-10233', 'DOCTOR', 'General practice', 'ronaki');
  const drRebaz = await clinician('Dr Rebaz Omer', 'KRG-MD-11872', 'DOCTOR', 'Cardiology', 'kani');
  const nurseShilan = await clinician('Nurse Shilan Aziz', 'KRG-RN-30551', 'NURSE', null, 'ronaki');

  // ---------- Main demo patient and children ----------
  const barzUser = await prisma.user.create({ data: { accountType: 'PATIENT', phone: '+9647500000001' } });
  const barz = await prisma.patient.create({
    data: {
      userId: barzUser.id, khsId: 'KH-100234', fullName: 'Barz Luqman', fullNameCkb: 'بەرز لوقمان', fullNameAr: 'برز لقمان',
      dateOfBirth: new Date('1979-05-04'), sex: 'Male', nationalIdNumber: '19794832017765', placeOfBirth: 'Erbil', bloodType: 'O+',
      governorate: 'Erbil', city: 'Erbil', address: 'Ankawa, Erbil', phone: '+9647500000001', preferredLanguage: 'en',
      occupation: 'Teacher', emergencyContact: 'Avan Luqman (wife) +964 750 000 0002', nominatedPharmacyId: shifa.id,
      documents: { create: { type: 'NATIONAL_ID', number: '19794832017765', printedName: 'Barz Luqman', printedDateOfBirth: new Date('1979-05-04'), expiresOn: new Date('2031-03-01'), verificationStatus: 'VERIFIED', verifiedAt: new Date() } },
      consents: {
        create: (['TERMS_PRIVACY_PERMANENT', 'CLINICIANS_SEE_RECORD', 'DOCUMENT_CORRECT', 'ID_SELFIE_SCAN', 'REMINDERS'] as const).map((kind) => ({ kind, granted: true, policyVersion: '1.0' })),
      },
      subscription: { create: { plan: 'YEARLY', status: 'ACTIVE', startedAt: new Date('2026-12-10'), renewsOn: new Date('2027-12-10') } },
      savedCards: { create: [{ brand: 'visa', last4: '4821', expMonth: 8, expYear: 2028 }, { brand: 'mastercard', last4: '3307', expMonth: 2, expYear: 2027 }] },
    },
  });
  await prisma.payment.create({
    data: { patientId: barz.id, purpose: 'SUBSCRIPTION', amountIQD: 5000, cardBrand: 'visa', cardLast4: '4821', status: 'PAID', paidAt: new Date('2026-12-10'), providerReference: 'demo-sub-0001' },
  });
  for (const e of RECORD_ENTRIES) {
    await prisma.recordEntry.create({
      data: {
        patientId: barz.id, section: SECTION_BY_NAME[e.section]!, title: e.title, meta: e.meta, body: e.body, chip: e.chip,
        tone: e.tone as Tone, groupLabel: e.groupLabel, sortOrder: e.sortOrder,
        data: 'action' in e ? { action: e.action } : undefined,
      },
    });
  }

  const lana = await prisma.patient.create({
    data: { khsId: 'KH-100871', fullName: 'Lana Barz', fullNameCkb: 'لانا بەرز', fullNameAr: 'لانا برز', dateOfBirth: new Date('2017-03-22'), sex: 'Female', bloodType: 'A+', city: 'Erbil', governorate: 'Erbil', address: 'Ankawa, Erbil' },
  });
  const aram = await prisma.patient.create({
    data: { khsId: 'KH-101342', fullName: 'Aram Barz', fullNameCkb: 'ئارام بەرز', fullNameAr: 'آرام برز', dateOfBirth: new Date('2021-06-10'), sex: 'Male', bloodType: 'O+', city: 'Erbil', governorate: 'Erbil', address: 'Ankawa, Erbil' },
  });
  await prisma.familyLink.createMany({
    data: [
      { guardianId: barz.id, childId: lana.id, relationship: 'Daughter', verificationStatus: 'VERIFIED', endsAt: new Date('2035-03-22') },
      { guardianId: barz.id, childId: aram.id, relationship: 'Son', verificationStatus: 'VERIFIED', endsAt: new Date('2039-06-10') },
    ],
  });
  await prisma.recordEntry.createMany({
    data: [
      { patientId: lana.id, section: 'ALLERGIES', title: 'No known allergies', tone: 'OK' },
      { patientId: lana.id, section: 'VACCINATIONS', title: 'Flu vaccine', meta: '10/10/2026 · Ronaki Health Centre', chip: 'Up to date', tone: 'OK' },
      { patientId: aram.id, section: 'ALLERGIES', title: 'Peanuts', meta: 'Food · recorded 2023', body: 'Hives and lip swelling.', chip: 'Severe', tone: 'BAD' },
      { patientId: aram.id, section: 'VACCINATIONS', title: 'Flu vaccine', meta: '10/10/2026 · Roj Children\'s Clinic', chip: 'Up to date', tone: 'OK' },
    ],
  });

  // ---------- Other clinic patients (clinician app) ----------
  const clinicPatients: Record<string, string> = {};
  let khsSeq = 100500;
  for (const [key, raw] of Object.entries(CLINIC_PATIENTS)) {
    // "st" in the clinician design shares Barz Luqman's ID number; give them their own.
    const p = key === 'st' ? { ...raw, num: '1979 4832 0177 66', phone: '+964 750 000 0011' } : raw;
    const [d, mo, y] = p.dob.split('/').map(Number);
    const row = await prisma.patient.create({
      data: {
        khsId: `KH-${khsSeq++}`, fullName: p.name, dateOfBirth: new Date(Date.UTC(y!, mo! - 1, d!)), sex: p.sex, bloodType: p.blood,
        nationalIdNumber: p.num.replace(/\s/g, ''), phone: p.phone.replace(/\s/g, ''), city: 'Erbil', governorate: 'Erbil',
      },
    });
    clinicPatients[key] = row.id;
    const entries: { section: RecordSection; title: string; tone: Tone; body?: string }[] = [];
    if (p.allergy !== 'None known') entries.push({ section: 'ALLERGIES', title: p.allergy, tone: 'BAD' });
    else entries.push({ section: 'ALLERGIES', title: 'No known allergies', tone: 'OK' });
    if (p.conditions !== 'None recorded') for (const c of p.conditions.split(', ')) entries.push({ section: 'PAST_MEDICAL', title: c, tone: 'WARN', body: 'Ongoing' });
    if (p.meds !== 'None') for (const m of p.meds.split(', ')) entries.push({ section: 'DRUG_HISTORY', title: m, tone: 'NEUTRAL', body: 'Current' });
    entries.push({ section: 'VISITS', title: 'Latest readings', tone: 'NEUTRAL', body: p.readings });
    await prisma.recordEntry.createMany({ data: entries.map((e) => ({ ...e, patientId: row.id })) });
  }

  // ---------- Availability ----------
  const days = workingDays(5);
  const services: ServiceType[] = ['GENERAL', 'SPECIALIST', 'LAB_TEST', 'IMAGING'];
  const slotRows: Prisma.AvailabilitySlotCreateManyInput[] = [];
  for (const f of FACILITIES) {
    const isPrivate = f.sector === 'Private';
    const svc: ServiceType[] = isPrivate ? [...services, 'VIDEO'] : services;
    days.forEach((day, i) => {
      for (const s of svc) {
        for (const t of DAY_TIMES[iraqWeekday(day)] ?? DAY_TIMES[i % 5]!) {
          const start = at(day, t);
          const clinicianId = f.id === 'ronaki' && s === 'GENERAL' ? drHemin.id : f.id === 'kani' && s === 'SPECIALIST' ? drRebaz.id : null;
          slotRows.push({
            facilityId: fac[f.id]!, clinicianId, service: s, mode: s === 'VIDEO' ? 'VIDEO' : 'IN_PERSON',
            start, end: new Date(start.getTime() + 20 * 60_000), feeIQD: isPrivate ? PRIVATE_FEES[s] : null,
          });
        }
      }
    });
  }
  // Dr Barz Luqman's own grid at Ronaki (clinician app).
  for (const day of days) {
    for (const t of GRID_TIMES) {
      const start = at(day, t);
      slotRows.push({ facilityId: fac.ronaki!, clinicianId: drBarz.id, service: 'GENERAL', start, end: new Date(start.getTime() + 20 * 60_000), status: t >= '11:20' ? 'BLOCKED' : 'OPEN' });
    }
  }
  await prisma.availabilitySlot.createMany({ data: slotRows });

  // Barz's next appointment: Dr Hemin Karim, 3rd working day, 09:20 if free, else first slot.
  async function bookFirst(where: Parameters<typeof prisma.availabilitySlot.findFirst>[0], patientId: string, reason: string | null) {
    const slot = await prisma.availabilitySlot.findFirst({ ...where, orderBy: { start: 'asc' } });
    if (!slot) return null;
    await prisma.availabilitySlot.update({ where: { id: slot.id }, data: { status: 'BOOKED' } });
    return prisma.appointment.create({
      data: { patientId, slotId: slot.id, facilityId: slot.facilityId, clinicianId: slot.clinicianId, service: slot.service, reason, status: 'BOOKED', paymentMethod: 'AT_RECEPTION' },
    });
  }
  const third = days[2]!;
  await bookFirst({ where: { clinicianId: drHemin.id, status: 'OPEN', start: { gte: third } } }, barz.id, 'Blood pressure review');
  // Lana's vaccination with Nurse Shilan Aziz.
  const lanaStart = at(days[3]!, '10:00');
  await prisma.availabilitySlot.create({ data: { facilityId: fac.ronaki!, clinicianId: nurseShilan.id, service: 'GENERAL', start: lanaStart, end: new Date(lanaStart.getTime() + 20 * 60_000) } });
  await bookFirst({ where: { clinicianId: nurseShilan.id, status: 'OPEN' } }, lana.id, 'Vaccination');

  // Today's clinic for Dr Barz Luqman (first working day).
  for (const s of CLINIC_SCHEDULE) {
    const start = at(days[0]!, s.time);
    const slot = await prisma.availabilitySlot.findFirst({ where: { clinicianId: drBarz.id, start } });
    const mode = s.kind === 'Phone' ? 'PHONE' : s.kind === 'Video' ? 'VIDEO' : 'IN_PERSON';
    if (!slot || slot.status === 'BOOKED') continue;
    await prisma.availabilitySlot.update({ where: { id: slot.id }, data: { status: 'BOOKED', mode } });
    await prisma.appointment.create({
      data: { patientId: clinicPatients[s.pid]!, slotId: slot.id, facilityId: fac.ronaki!, clinicianId: drBarz.id, service: 'GENERAL', reason: s.reason, status: 'BOOKED', paymentMethod: 'AT_RECEPTION' },
    });
  }

  // ---------- Messages ----------
  for (const c of CONVERSATIONS) {
    const facilityId = c.facility ? (await prisma.facility.findFirst({ where: { name: c.facility } }))?.id ?? null : null;
    await prisma.conversation.create({
      data: {
        patientId: barz.id, facilityId, canReply: c.canReply,
        messages: {
          create: c.msgs.map((m, i) => ({
            senderType: c.facility === null ? 'SYSTEM' : m.me ? 'PATIENT' : 'FACILITY',
            body: m.text, sentAt: parseWhen(m.time),
            readAt: c.unread && i === c.msgs.length - 1 ? null : parseWhen(m.time),
          })),
        },
      },
    });
  }
  for (const [pid, msgs] of Object.entries(CLINIC_MESSAGES)) {
    await prisma.conversation.create({
      data: {
        patientId: clinicPatients[pid]!, facilityId: fac.ronaki!,
        messages: {
          create: msgs.map((m) => ({
            senderType: m.fromPt ? 'PATIENT' : 'FACILITY', senderClinicianId: m.fromPt ? null : drBarz.id, body: m.text,
            sentAt: parseWhen(/^\d\d:\d\d$/.test(m.when) ? `Today, ${m.when}` : m.meta.match(/(\d\d:\d\d)$/) ? `${m.when}, ${m.meta.slice(-5)}` : m.when),
            readAt: m.fromPt ? null : new Date(),
          })),
        },
      },
    });
  }

  // ---------- Prescriptions ----------
  const rx: Record<string, string> = {};
  for (const m of MEDICINES) {
    const row = await prisma.prescription.create({
      data: { patientId: barz.id, prescriberId: drHemin.id, medicationName: m.name, dose: m.dose, quantity: m.qty, lastIssuedAt: dmy(m.last) },
    });
    rx[m.id] = row.id;
  }
  await prisma.prescriptionRequest.create({
    data: {
      patientId: barz.id, pharmacyId: shifa.id, status: 'READY', decidedById: drHemin.id, decidedAt: dmy('13/11/2026'),
      createdAt: dmy('12/11/2026'), items: { create: [{ prescriptionId: rx.aml! }, { prescriptionId: rx.ator! }] },
    },
  });
  for (const r of RX_REQUESTS) {
    const patientId = clinicPatients[r.pid]!;
    const [name, qty] = r.meds.split(' × ');
    const prescriptionId = (await prisma.prescription.create({ data: { patientId, prescriberId: drBarz.id, medicationName: name!, dose: 'As directed', quantity: qty ?? '1' } })).id;
    await prisma.prescriptionRequest.create({
      data: { patientId, pharmacyId: shifa.id, status: 'WAITING', note: r.note, items: { create: [{ prescriptionId }] } },
    });
  }

  console.log('Demo data loaded.');
  console.log('  Patient sign-in: national ID 1979 4832 0177 65 (or +964 750 000 0001), code from DEMO_OTP_CODE (default 123456)');
  console.log(`  Clinician sign-in: licence KRG-MD-20417, password ${DEMO_PASSWORD}, code from DEMO_OTP_CODE or authenticator secret ${DEMO_TOTP_SECRET}`);
}

/**
 * Pharmacy, laboratory and referral demo data. Runs on its own so databases seeded before these
 * portals existed get it too. Skips if the demo laboratory already exists.
 */
async function seedPortals() {
  if (await prisma.facility.findUnique({ where: { slug: 'erbil-central-lab' } })) return;
  const bySlug = async (slug: string) => (await prisma.facility.findUniqueOrThrow({ where: { slug } })).id;
  const byKhs = async (khsId: string) => prisma.patient.findUniqueOrThrow({ where: { khsId } });
  const byLicence = async (licenceNumber: string) => prisma.clinician.findUniqueOrThrow({ where: { licenceNumber } });
  const ronaki = await bySlug('ronaki');
  const kani = await bySlug('kani');
  const nish = await bySlug('nish');
  const shifa = await bySlug('shifa');

  const lab = await prisma.facility.create({
    data: { slug: 'erbil-central-lab', name: 'Erbil Central Laboratory', kind: 'LAB', typeLabel: 'Laboratory', sector: 'PUBLIC', city: 'Erbil', governorate: 'Erbil', address: 'Gulan Street, Erbil' },
  });
  await prisma.facility.create({
    data: { slug: 'zheen-lab', name: 'Zheen Medical Laboratory', kind: 'LAB', typeLabel: 'Laboratory', sector: 'PRIVATE', city: 'Sulaymaniyah', governorate: 'Sulaymaniyah', address: 'Salim Street, Sulaymaniyah' },
  });
  await prisma.facility.create({
    data: { slug: 'nawroz-pharmacy', name: 'Nawroz Pharmacy', kind: 'PHARMACY', typeLabel: 'Pharmacy', sector: 'PRIVATE', city: 'Sulaymaniyah', governorate: 'Sulaymaniyah', address: 'Sarchinar, Sulaymaniyah' },
  });

  const passwordHash = hashPassword(DEMO_PASSWORD);
  async function staff(fullName: string, licenceNumber: string, role: 'PHARMACIST' | 'LAB', facilityId: string) {
    const user = await prisma.user.create({ data: { accountType: 'CLINICIAN', passwordHash, totpSecret: DEMO_TOTP_SECRET } });
    return prisma.clinician.create({ data: { userId: user.id, fullName, licenceNumber, role, facilities: { create: { facilityId, isPrimary: true } } } });
  }
  const pharmacist = await staff('Pharmacist Dilan Aziz', 'KRG-PH-40112', 'PHARMACIST', shifa);
  await staff('Sara Jalal (Biomedical scientist)', 'KRG-LB-50218', 'LAB', lab.id);

  const drBarz = await byLicence('KRG-MD-20417');
  const drHemin = await byLicence('KRG-MD-10233');
  const drRebaz = await byLicence('KRG-MD-11872');
  const barz = await byKhs('KH-100234');
  const hana = await byKhs('KH-100501');
  const kawa = await byKhs('KH-100502');
  const shno = await byKhs('KH-100503');
  const bha = await byKhs('KH-100500');
  const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000);

  // Lab worklist: new, sample taken and resulted orders.
  await prisma.labOrder.createMany({
    data: [
      { reference: 'LAB-240117', patientId: kawa.id, orderedById: drBarz.id, fromFacilityId: ronaki, labId: lab.id, tests: ['HbA1c', 'Fasting blood sugar', 'Kidney function (eGFR)'], priority: 'ROUTINE', clinicalNotes: 'Type 2 diabetes review. On metformin 500mg twice daily.', createdAt: hoursAgo(20) },
      { reference: 'LAB-240121', patientId: shno.id, orderedById: drHemin.id, fromFacilityId: ronaki, labId: lab.id, tests: ['Full blood count', 'CRP'], priority: 'URGENT', clinicalNotes: 'Back pain with fever for 3 days. Rule out infection.', createdAt: hoursAgo(3) },
      { reference: 'LAB-240098', patientId: hana.id, orderedById: drBarz.id, fromFacilityId: ronaki, labId: lab.id, tests: ['Thyroid function (TSH)'], priority: 'ROUTINE', clinicalNotes: 'Tiredness and dry skin.', status: 'SAMPLE_TAKEN', sampleTakenAt: hoursAgo(5), createdAt: hoursAgo(28) },
      { reference: 'LAB-240102', patientId: barz.id, orderedById: drHemin.id, fromFacilityId: ronaki, labId: lab.id, tests: ['Cholesterol (total)', 'Liver function'], priority: 'ROUTINE', clinicalNotes: 'Annual review. On atorvastatin.', status: 'SAMPLE_TAKEN', sampleTakenAt: hoursAgo(2), createdAt: hoursAgo(26) },
      {
        reference: 'LAB-240064', patientId: bha.id, orderedById: drBarz.id, fromFacilityId: ronaki, labId: lab.id, tests: ['Kidney function (eGFR)', 'Potassium'], priority: 'ROUTINE', status: 'RESULTED',
        sampleTakenAt: hoursAgo(50), resultedAt: hoursAgo(30), createdAt: hoursAgo(72),
        results: [{ test: 'Kidney function (eGFR)', value: '74', unit: 'mL/min', range: 'above 60', flag: 'NORMAL' }, { test: 'Potassium', value: '4.2', unit: 'mmol/L', range: '3.5 to 5.3', flag: 'NORMAL' }],
      },
    ],
  });

  // Electronic prescriptions at Shifa Pharmacy: one to prepare, one ready, one collected.
  async function eRx(patientId: string, prescriberId: string, meds: [string, string, string, string][], status: 'APPROVED' | 'READY' | 'COLLECTED', h: number) {
    const rx = [];
    for (const [name, dose, quantity, instructions] of meds) {
      rx.push(await prisma.prescription.create({ data: { patientId, prescriberId, medicationName: name, dose, quantity, instructions, repeat: false, lastIssuedAt: hoursAgo(h) } }));
    }
    await prisma.prescriptionRequest.create({
      data: {
        patientId, pharmacyId: shifa, source: 'NEW', status, decidedById: prescriberId, decidedAt: hoursAgo(h),
        readyAt: status !== 'APPROVED' ? hoursAgo(h - 1) : null, collectedAt: status === 'COLLECTED' ? hoursAgo(h - 2) : null,
        dispensedById: status !== 'APPROVED' ? pharmacist.id : null, createdAt: hoursAgo(h),
        items: { create: rx.map((p) => ({ prescriptionId: p.id })) },
      },
    });
  }
  await eRx(hana.id, drBarz.id, [['Emollient cream', '500g', '1 tub', 'Apply to dry skin twice a day'], ['Hydrocortisone 1% cream', 'Thin layer', '30g', 'Twice a day for 7 days only']], 'APPROVED', 2);
  await eRx(shno.id, drHemin.id, [['Ibuprofen 400mg tablets', 'One three times a day', '21 tablets', 'Take with food. Stop if stomach pain.']], 'APPROVED', 1);
  await eRx(kawa.id, drBarz.id, [['Metformin 500mg tablets', 'One twice a day', '56 tablets', 'Take with breakfast and evening meal']], 'READY', 6);
  await eRx(bha.id, drBarz.id, [['Amlodipine 10mg tablets', 'One daily', '28 tablets', 'Take in the morning']], 'COLLECTED', 30);

  // Referrals: one sent from Ronaki to Kani (cardiology), and two arriving at Ronaki.
  await prisma.referral.createMany({
    data: [
      { reference: 'REF-310045', patientId: bha.id, fromClinicianId: drBarz.id, fromFacilityId: ronaki, toFacilityId: kani, specialty: 'Cardiology', reason: 'Blood pressure still above 150/95 on amlodipine 10mg. Please assess for further treatment and heart scan.', urgency: 'ROUTINE', createdAt: hoursAgo(26) },
      { reference: 'REF-310051', patientId: kawa.id, fromClinicianId: drRebaz.id, fromFacilityId: kani, toFacilityId: ronaki, specialty: 'General practice', reason: 'Seen in cardiology clinic. Heart scan normal. Please continue diabetes care and repeat HbA1c in 3 months.', urgency: 'ROUTINE', createdAt: hoursAgo(10) },
      { reference: 'REF-310052', patientId: shno.id, fromClinicianId: drRebaz.id, fromFacilityId: nish, toFacilityId: ronaki, specialty: 'General practice', reason: 'Discharged after 2 days with kidney infection. Please review in one week and check blood results.', urgency: 'URGENT', createdAt: hoursAgo(4) },
    ],
  });
  console.log('Portal demo data loaded: pharmacist KRG-PH-40112, lab scientist KRG-LB-50218.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

/**
 * National demo data: hospitals and services in all six governorates, a hospital with wards and an
 * emergency department, radiology, the medicine register with a recall, pharmacy stock, disease
 * reports and a Ministry of Health account. Idempotent: skipped if already loaded.
 */
async function seedNational() {
  if (await prisma.facility.findUnique({ where: { slug: 'rizgary' } })) return;
  const DAY = 86400_000;
  const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000);
  const minsAgo = (m: number) => new Date(Date.now() - m * 60_000);
  const daysAgo = (d: number) => new Date(Date.now() - d * DAY);
  const inDays = (d: number) => new Date(Date.now() + d * DAY);
  let lic = 1000;
  async function fac(slug: string, name: string, kind: FacilityKind, typeLabel: string, sector: 'PUBLIC' | 'PRIVATE', governorate: string, city: string, address: string, bedCount?: number) {
    lic += 7;
    return prisma.facility.create({ data: { slug, name, kind, typeLabel, sector, governorate, city, address, bedCount: bedCount ?? null, licenceNumber: `MOH-${sector === 'PUBLIC' ? 'G' : 'P'}-${lic}`, phone: `066 ${200 + (lic % 700)} ${1000 + lic}` } });
  }
  // Facilities across the Kurdistan Region.
  const rizgary = await fac('rizgary', 'Rizgary Teaching Hospital', 'HOSPITAL', 'Teaching hospital', 'PUBLIC', 'Erbil', 'Erbil', '100 Metre Road, Erbil', 420);
  await fac('erbil-emergency', 'Erbil Emergency Hospital', 'HOSPITAL', 'Emergency hospital', 'PUBLIC', 'Erbil', 'Erbil', '60 Metre Street, Erbil', 250);
  await fac('erbil-maternity', 'Erbil Maternity Teaching Hospital', 'HOSPITAL', 'Maternity hospital', 'PUBLIC', 'Erbil', 'Erbil', 'Shorsh, Erbil', 300);
  await fac('raparin-children', 'Raparin Children\'s Hospital', 'HOSPITAL', 'Children\'s hospital', 'PUBLIC', 'Erbil', 'Erbil', 'Raparin, Erbil', 180);
  await fac('shar-hospital', 'Shar Hospital', 'HOSPITAL', 'General hospital', 'PUBLIC', 'Sulaymaniyah', 'Sulaymaniyah', 'Bakhtiari, Sulaymaniyah', 400);
  await fac('suli-emergency', 'Sulaymaniyah Emergency Hospital', 'HOSPITAL', 'Emergency hospital', 'PUBLIC', 'Sulaymaniyah', 'Sulaymaniyah', 'Malkandi, Sulaymaniyah', 220);
  await fac('azadi', 'Azadi Teaching Hospital', 'HOSPITAL', 'Teaching hospital', 'PUBLIC', 'Duhok', 'Duhok', 'Azadi, Duhok', 350);
  await fac('duhok-emergency', 'Duhok Emergency Hospital', 'HOSPITAL', 'Emergency hospital', 'PUBLIC', 'Duhok', 'Duhok', 'Nakhoshkhana Street, Duhok', 160);
  await fac('halabja-general', 'Halabja General Hospital', 'HOSPITAL', 'General hospital', 'PUBLIC', 'Halabja', 'Halabja', 'Halabja centre', 150);
  await fac('kalar-general', 'Kalar General Hospital', 'HOSPITAL', 'General hospital', 'PUBLIC', 'Garmiyan', 'Kalar', 'Kalar centre', 140);
  await fac('ranya-general', 'Ranya General Hospital', 'HOSPITAL', 'General hospital', 'PUBLIC', 'Raparin', 'Ranya', 'Ranya centre', 120);
  await fac('soran-general', 'Soran General Hospital', 'HOSPITAL', 'General hospital', 'PUBLIC', 'Erbil', 'Soran', 'Soran centre', 110);
  await fac('hawler-private', 'Hawler Private Hospital', 'HOSPITAL', 'Private hospital', 'PRIVATE', 'Erbil', 'Erbil', 'Gulan Street, Erbil', 90);
  await fac('baran-private', 'Baran Private Hospital', 'HOSPITAL', 'Private hospital', 'PRIVATE', 'Sulaymaniyah', 'Sulaymaniyah', 'Salim Street, Sulaymaniyah', 70);
  await fac('nobel-duhok', 'Nobel Private Hospital', 'HOSPITAL', 'Private hospital', 'PRIVATE', 'Duhok', 'Duhok', 'Malta, Duhok', 60);
  await fac('ankawa-phc', 'Ankawa Primary Health Care Centre', 'HEALTH_CENTRE', 'Primary health care centre', 'PUBLIC', 'Erbil', 'Erbil', 'Ankawa, Erbil');
  await fac('bakhtiari-phc', 'Bakhtiari Primary Health Care Centre', 'HEALTH_CENTRE', 'Primary health care centre', 'PUBLIC', 'Sulaymaniyah', 'Sulaymaniyah', 'Bakhtiari, Sulaymaniyah');
  await fac('zakho-phc', 'Zakho Primary Health Care Centre', 'HEALTH_CENTRE', 'Primary health care centre', 'PUBLIC', 'Duhok', 'Zakho', 'Zakho centre');
  await fac('chamchamal-phc', 'Chamchamal Primary Health Care Centre', 'HEALTH_CENTRE', 'Primary health care centre', 'PUBLIC', 'Sulaymaniyah', 'Chamchamal', 'Chamchamal centre');
  await fac('kifri-phc', 'Kifri Primary Health Care Centre', 'HEALTH_CENTRE', 'Primary health care centre', 'PUBLIC', 'Garmiyan', 'Kifri', 'Kifri centre');
  await fac('qaladiza-phc', 'Qaladiza Primary Health Care Centre', 'HEALTH_CENTRE', 'Primary health care centre', 'PUBLIC', 'Raparin', 'Qaladiza', 'Qaladiza centre');
  await fac('dr-nazanin-clinic', 'Dr Nazanin Ahmed Children\'s Clinic', 'CLINIC', 'Private doctor\'s clinic', 'PRIVATE', 'Erbil', 'Erbil', 'Doctors\' Street, Erbil');
  await fac('dr-karwan-clinic', 'Dr Karwan Salih Heart Clinic', 'CLINIC', 'Private doctor\'s clinic', 'PRIVATE', 'Sulaymaniyah', 'Sulaymaniyah', 'Doctors\' Street, Sulaymaniyah');
  const rizgaryPharmacy = await fac('rizgary-pharmacy', 'Rizgary Hospital Pharmacy', 'PHARMACY', 'Government pharmacy', 'PUBLIC', 'Erbil', 'Erbil', 'Rizgary Teaching Hospital, Erbil');
  await fac('shar-pharmacy', 'Shar Hospital Pharmacy', 'PHARMACY', 'Government pharmacy', 'PUBLIC', 'Sulaymaniyah', 'Sulaymaniyah', 'Shar Hospital, Sulaymaniyah');
  await fac('duhok-central-pharmacy', 'Duhok Central Pharmacy', 'PHARMACY', 'Private pharmacy', 'PRIVATE', 'Duhok', 'Duhok', 'Kawa Street, Duhok');
  const imagingCentre = await fac('erbil-imaging', 'Erbil Diagnostic Imaging Centre', 'IMAGING', 'Imaging centre', 'PRIVATE', 'Erbil', 'Erbil', '40 Metre Street, Erbil');
  await fac('duhok-lab', 'Duhok Public Health Laboratory', 'LAB', 'Public health laboratory', 'PUBLIC', 'Duhok', 'Duhok', 'Azadi, Duhok');

  // Staff for the new departments.
  const passwordHash = hashPassword(DEMO_PASSWORD);
  async function staff(fullName: string, licenceNumber: string, role: 'DOCTOR' | 'NURSE' | 'RADIOLOGY' | 'MINISTRY' | 'PHARMACIST', facilityIds: string[], specialty?: string) {
    const user = await prisma.user.create({ data: { accountType: 'CLINICIAN', passwordHash, totpSecret: DEMO_TOTP_SECRET } });
    return prisma.clinician.create({ data: { userId: user.id, fullName, licenceNumber, role, specialty: specialty ?? null, facilities: { create: facilityIds.map((facilityId, i) => ({ facilityId, isPrimary: i === 0 })) } } });
  }
  const drAso = await staff('Dr Aso Kamal', 'KRG-MD-30115', 'DOCTOR', [rizgary.id], 'Emergency medicine');
  await staff('Nurse Rozhan Hama', 'KRG-RN-30220', 'NURSE', [rizgary.id], 'Emergency nursing');
  const drShilan = await staff('Dr Shilan Faraj', 'KRG-RD-60231', 'RADIOLOGY', [rizgary.id, imagingCentre.id], 'Consultant radiologist');
  await staff('Ministry of Health (demo)', 'KRG-MOH-00001', 'MINISTRY', []);
  await staff('Pharmacist Hawre Omar', 'KRG-PH-40177', 'PHARMACIST', [rizgaryPharmacy.id]);
  const drBarz = await prisma.clinician.findUniqueOrThrow({ where: { licenceNumber: 'KRG-MD-20417' } });
  const ronaki = (await prisma.facility.findUniqueOrThrow({ where: { slug: 'ronaki' } })).id;

  // More patients (made-up), so the hospital and Ministry screens have realistic volumes.
  const people: [string, string, string, string, string, string, string][] = [
    ['KH-100610', 'Dara Othman', 'دارا عوسمان', 'دارا عثمان', '1958-02-11', 'Male', 'Erbil'],
    ['KH-100611', 'Nasreen Qadir', 'نەسرین قادر', 'نسرين قادر', '1971-07-30', 'Female', 'Erbil'],
    ['KH-100612', 'Rebwar Hussein', 'ڕێبوار حوسێن', 'ريبوار حسين', '1990-11-05', 'Male', 'Erbil'],
    ['KH-100613', 'Avin Sabir', 'ئاڤین سابیر', 'آفين صابر', '2012-04-18', 'Female', 'Erbil'],
    ['KH-100614', 'Jamal Mustafa', 'جەمال مستەفا', 'جمال مصطفى', '1946-09-02', 'Male', 'Erbil'],
    ['KH-100615', 'Sozan Ali', 'سۆزان عەلی', 'سوزان علي', '1984-01-25', 'Female', 'Erbil'],
    ['KH-100616', 'Hiwa Karim', 'هیوا کەریم', 'هيوا كريم', '1999-06-14', 'Male', 'Erbil'],
    ['KH-100617', 'Gulala Faiq', 'گوڵاڵە فایەق', 'گلاله فائق', '1966-12-09', 'Female', 'Erbil'],
    ['KH-100618', 'Bryar Nawzad', 'بریار نەوزاد', 'بريار نوزاد', '1979-03-21', 'Male', 'Duhok'],
    ['KH-100619', 'Sakar Jalal', 'سەکار جەلال', 'سكار جلال', '2019-08-08', 'Male', 'Sulaymaniyah'],
    ['KH-100620', 'Kani Rashid', 'کانی ڕەشید', 'كاني رشيد', '1988-10-12', 'Female', 'Sulaymaniyah'],
    ['KH-100621', 'Shwan Abdulla', 'شوان عەبدوڵڵا', 'شوان عبدالله', '1975-05-27', 'Male', 'Raparin'],
  ];
  const pts: Record<string, string> = {};
  for (const [khsId, fullName, fullNameCkb, fullNameAr, dob, sex, gov] of people) {
    const p = await prisma.patient.create({ data: { khsId, fullName, fullNameCkb, fullNameAr, dateOfBirth: new Date(dob), sex, governorate: gov, city: gov === 'Raparin' ? 'Ranya' : gov, bloodType: ['O+', 'A+', 'B+', 'AB+', 'O-'][khsId.charCodeAt(9) % 5], phone: `0750${khsId.slice(3)}0` } });
    pts[khsId] = p.id;
  }
  const kawa = (await prisma.patient.findUniqueOrThrow({ where: { khsId: 'KH-100502' } })).id;
  const barz = (await prisma.patient.findUniqueOrThrow({ where: { khsId: 'KH-100234' } })).id;

  // Wards and beds at Rizgary.
  const wardDefs: [string, string, number][] = [['Medical ward A', 'General medicine', 12], ['Surgical ward', 'General surgery', 10], ['Coronary care unit', 'Cardiology', 6], ['Paediatric ward', 'Paediatrics', 8], ['Intensive care unit', 'Critical care', 6]];
  const beds: Record<string, string[]> = {};
  const wardIds: Record<string, string> = {};
  for (const [name, specialty, n] of wardDefs) {
    const w = await prisma.ward.create({ data: { facilityId: rizgary.id, name, specialty } });
    wardIds[name] = w.id;
    beds[name] = [];
    for (let i = 1; i <= n; i++) beds[name].push((await prisma.bed.create({ data: { wardId: w.id, label: `${name[0]}${i}` } })).id);
  }
  const admit = (khs: string, ward: string, bed: number, reason: string, source: string, d: number) =>
    prisma.admission.create({ data: { reference: `ADM-7${String(Math.floor(Math.random() * 90000) + 10000)}`, patientId: pts[khs] ?? khs, facilityId: rizgary.id, wardId: wardIds[ward]!, bedId: beds[ward]![bed]!, attendingId: drAso.id, source, reason, admittedAt: daysAgo(d) } });
  await admit('KH-100610', 'Medical ward A', 0, 'Community-acquired pneumonia', 'EMERGENCY', 3);
  await admit('KH-100614', 'Medical ward A', 2, 'Heart failure, fluid overload', 'EMERGENCY', 5);
  await admit('KH-100611', 'Surgical ward', 1, 'Laparoscopic cholecystectomy', 'ELECTIVE', 1);
  await admit('KH-100617', 'Coronary care unit', 0, 'Acute coronary syndrome (NSTEMI)', 'EMERGENCY', 2);
  await admit('KH-100613', 'Paediatric ward', 3, 'Acute asthma', 'EMERGENCY', 1);
  await admit('KH-100615', 'Intensive care unit', 1, 'Diabetic ketoacidosis', 'EMERGENCY', 2);
  await admit(kawa, 'Medical ward A', 5, 'Kidney infection (pyelonephritis)', 'REFERRAL', 4);

  // Emergency department board at Rizgary.
  const ed = (khs: string, complaint: string, mode: string, mins: number, triage: number | null, status: 'WAITING' | 'IN_TREATMENT', obs?: object) =>
    prisma.edVisit.create({ data: { reference: `ED-5${String(Math.floor(Math.random() * 90000) + 10000)}`, patientId: pts[khs] ?? khs, facilityId: rizgary.id, arrivalMode: mode, complaint, triage, observations: obs, status, arrivedAt: minsAgo(mins), ...(status === 'IN_TREATMENT' ? { seenAt: minsAgo(mins - 8), seenById: drAso.id } : {}) } });
  await ed('KH-100612', 'Road traffic accident, leg injury', 'AMBULANCE', 25, 2, 'IN_TREATMENT', { pulse: 112, systolic: 104, diastolic: 66, spo2: 97, pain: 8 });
  await ed('KH-100616', 'Chest pain for 1 hour', 'WALK_IN', 14, 2, 'WAITING', { pulse: 98, systolic: 148, diastolic: 92, spo2: 96, pain: 6 });
  await ed('KH-100618', 'High fever and rash after tick bite', 'WALK_IN', 70, 3, 'WAITING', { pulse: 104, temperature: 39.4, spo2: 97 });
  await ed('KH-100620', 'Abdominal pain, vomiting', 'WALK_IN', 95, 3, 'WAITING', { pulse: 92, temperature: 37.9, pain: 7 });
  await ed('KH-100621', 'Cut to hand', 'WALK_IN', 130, 4, 'WAITING', { pain: 3 });
  await ed('KH-100619', 'Child with cough and fever', 'WALK_IN', 6, null, 'WAITING');
  await ed(barz, 'Dizziness', 'WALK_IN', 3, null, 'WAITING');

  // Radiology worklist at Rizgary.
  const rad = (khs: string, modality: 'XRAY' | 'CT' | 'MRI' | 'ULTRASOUND', bodyPart: string, q: string, priority: 'ROUTINE' | 'URGENT', status: 'ORDERED' | 'SCHEDULED' | 'PERFORMED' | 'REPORTED', h: number, extra: object = {}) =>
    prisma.imagingOrder.create({ data: { reference: `RAD-8${String(Math.floor(Math.random() * 90000) + 10000)}`, patientId: pts[khs] ?? khs, orderedById: khs.startsWith('KH-1006') ? drAso.id : drBarz.id, fromFacilityId: khs.startsWith('KH-1006') ? rizgary.id : ronaki, centreId: rizgary.id, modality, bodyPart, clinicalQuestion: q, priority, status, createdAt: hoursAgo(h), ...extra } });
  await rad('KH-100612', 'XRAY', 'Left leg (tibia and fibula)', 'Road traffic accident. Deformity of left shin. Fracture?', 'URGENT', 'PERFORMED', 0.3, { performedAt: minsAgo(10) });
  await rad('KH-100616', 'CT', 'Chest (CT pulmonary angiogram)', 'Chest pain and breathlessness. Pulmonary embolism?', 'URGENT', 'ORDERED', 0.2, { contrast: true });
  await rad('KH-100610', 'XRAY', 'Chest', 'Pneumonia: check for improvement after 3 days of antibiotics.', 'ROUTINE', 'ORDERED', 6);
  await rad(barz, 'ULTRASOUND', 'Abdomen', 'Raised liver tests. Fatty liver? Gallstones?', 'ROUTINE', 'SCHEDULED', 30, { scheduledAt: inDays(2) });
  await rad('KH-100614', 'XRAY', 'Chest', 'Heart failure: fluid on the lungs?', 'ROUTINE', 'REPORTED', 100, { performedAt: hoursAgo(98), reportedAt: hoursAgo(96), reportedById: drShilan.id, findings: 'Enlarged heart. Fluid in the lower parts of both lungs and small fluid collections at both lung bases. No pneumothorax.', impression: 'Heart failure with fluid on the lungs (pulmonary oedema).' });

  // National medicine register (Kurdistan Medical Control Agency). Registration numbers are made up.
  const meds: [string, string, string, string, string, string, number, boolean, boolean][] = [
    ['Amoxicillin', 'Amoxil', 'Capsule', '500mg', 'GSK', 'United Kingdom', 4500, false, true],
    ['Amoxicillin and clavulanic acid', 'Augmentin', 'Tablet', '625mg', 'GSK', 'United Kingdom', 9000, false, true],
    ['Azithromycin', 'Zithromax', 'Tablet', '500mg', 'Pfizer', 'United States', 8500, false, true],
    ['Ceftriaxone', 'Rocephin', 'Injection', '1g', 'Roche', 'Switzerland', 6000, false, true],
    ['Ciprofloxacin', 'Ciprobay', 'Tablet', '500mg', 'Bayer', 'Germany', 7000, false, true],
    ['Paracetamol', 'Panadol', 'Tablet', '500mg', 'GSK', 'United Kingdom', 1500, false, true],
    ['Ibuprofen', 'Brufen', 'Tablet', '400mg', 'Abbott', 'United States', 2500, false, true],
    ['Metformin', 'Glucophage', 'Tablet', '500mg', 'Merck', 'Germany', 3500, false, true],
    ['Insulin glargine', 'Lantus', 'Injection pen', '100 units/mL', 'Sanofi', 'France', 32000, false, true],
    ['Amlodipine', 'Norvasc', 'Tablet', '5mg', 'Pfizer', 'United States', 4000, false, true],
    ['Amlodipine', 'Norvasc', 'Tablet', '10mg', 'Pfizer', 'United States', 5500, false, true],
    ['Atorvastatin', 'Lipitor', 'Tablet', '20mg', 'Pfizer', 'United States', 9500, false, true],
    ['Bisoprolol', 'Concor', 'Tablet', '5mg', 'Merck', 'Germany', 5000, false, true],
    ['Aspirin', 'Aspocid', 'Tablet', '75mg', 'Pioneer (SDI)', 'Iraq', 1000, false, true],
    ['Clopidogrel', 'Plavix', 'Tablet', '75mg', 'Sanofi', 'France', 14000, false, true],
    ['Omeprazole', 'Losec', 'Capsule', '20mg', 'AstraZeneca', 'Sweden', 4500, false, true],
    ['Salbutamol', 'Ventolin', 'Inhaler', '100mcg', 'GSK', 'United Kingdom', 6000, false, true],
    ['Levothyroxine', 'Euthyrox', 'Tablet', '50mcg', 'Merck', 'Germany', 3000, false, true],
    ['Morphine sulfate', 'MST Continus', 'Tablet', '10mg', 'Napp', 'United Kingdom', 12000, true, true],
    ['Tramadol', 'Tramal', 'Capsule', '50mg', 'Grünenthal', 'Germany', 4000, true, false],
    ['Diazepam', 'Valium', 'Tablet', '5mg', 'Roche', 'Switzerland', 2500, true, true],
    ['Hydrocortisone', 'Dermacort', 'Cream', '1%', 'Pioneer (SDI)', 'Iraq', 2000, false, false],
    ['Emollient', 'Diprobase', 'Cream', '500g', 'Bayer', 'Germany', 8000, false, false],
    ['Oral rehydration salts', 'ORS', 'Powder sachet', '20.5g', 'Samarra Drug Industries', 'Iraq', 500, false, true],
  ];
  const medIds: Record<string, string> = {};
  let n = 1100;
  for (const [genericName, brandName, form, strength, manufacturer, country, price, controlled, essential] of meds) {
    n += 13;
    const m = await prisma.medicine.create({ data: { registrationNo: `KMCA-${n}`, genericName, brandName, form, strength, manufacturer, country, officialPriceIQD: price, controlled, essential } });
    medIds[`${genericName} ${strength}`] = m.id;
    await prisma.medicineBatch.createMany({ data: [
      { medicineId: m.id, batchNo: `B${n}A`, expiresOn: inDays(500 + (n % 300)) },
      { medicineId: m.id, batchNo: `B${n}B`, expiresOn: inDays(60 + (n % 50)) },
    ] });
  }
  // A recalled batch and a suspended product, as the Ministry would issue.
  await prisma.medicineBatch.updateMany({ where: { batchNo: 'B1191A' }, data: { status: 'RECALLED', note: 'Recalled 2 December 2026: tablets failed the dissolution test at the border quality control laboratory.' } });
  await prisma.medicine.update({ where: { id: medIds['Tramadol 50mg']! }, data: { status: 'SUSPENDED', statusNote: 'Suspended pending investigation of diversion. Do not sell.' } });

  // Stock at Shifa Pharmacy (private) and Rizgary Hospital Pharmacy (government).
  const shifa = (await prisma.facility.findUniqueOrThrow({ where: { slug: 'shifa' } })).id;
  const batches = await prisma.medicineBatch.findMany();
  const stock = async (facilityId: string, key: string, which: 'A' | 'B', quantity: number, reorderLevel = 20) => {
    const medicineId = medIds[key]!;
    const b = batches.find((x) => x.medicineId === medicineId && x.batchNo.endsWith(which))!;
    await prisma.stockItem.create({ data: { facilityId, medicineId, batchNo: b.batchNo, expiresOn: b.expiresOn, quantity, reorderLevel } });
  };
  for (const [key, which, q] of [['Amoxicillin 500mg', 'A', 140], ['Paracetamol 500mg', 'A', 320], ['Ibuprofen 400mg', 'A', 45], ['Metformin 500mg', 'A', 12], ['Amlodipine 10mg', 'A', 64], ['Amlodipine 5mg', 'A', 0], ['Atorvastatin 20mg', 'A', 38], ['Omeprazole 20mg', 'A', 90], ['Salbutamol 100mcg', 'B', 16], ['Levothyroxine 50mcg', 'A', 30], ['Hydrocortisone 1%', 'A', 22], ['Emollient 500g', 'A', 18], ['Aspirin 75mg', 'A', 6], ['Azithromycin 500mg', 'B', 25]] as const) {
    await stock(shifa, key, which, q);
  }
  for (const [key, which, q] of [['Ceftriaxone 1g', 'A', 600], ['Insulin glargine 100 units/mL', 'A', 80], ['Morphine sulfate 10mg', 'A', 40], ['Oral rehydration salts 20.5g', 'A', 1500], ['Paracetamol 500mg', 'A', 2400], ['Clopidogrel 75mg', 'A', 15], ['Bisoprolol 5mg', 'A', 9]] as const) {
    await stock(rizgaryPharmacy.id, key, which, q, 50);
  }

  // Disease surveillance reports over the last month.
  const reports: [string, string, 'SUSPECTED' | 'CONFIRMED', number][] = [
    ['KH-100618', 'Crimean-Congo haemorrhagic fever', 'SUSPECTED', 0], ['KH-100620', 'Cholera', 'CONFIRMED', 2], ['KH-100619', 'Measles', 'CONFIRMED', 4],
    ['KH-100621', 'Brucellosis', 'CONFIRMED', 6], ['KH-100610', 'Tuberculosis', 'CONFIRMED', 9], ['KH-100613', 'Hepatitis A', 'CONFIRMED', 11],
    ['KH-100612', 'Leishmaniasis', 'SUSPECTED', 14], ['KH-100616', 'Typhoid fever', 'CONFIRMED', 17], ['KH-100611', 'Brucellosis', 'SUSPECTED', 20],
    ['KH-100615', 'Measles', 'SUSPECTED', 22], ['KH-100617', 'Crimean-Congo haemorrhagic fever', 'CONFIRMED', 25], ['KH-100614', 'Cholera', 'SUSPECTED', 27],
  ];
  const govOf = (khs: string) => people.find((p) => p[0] === khs)![6];
  let r = 4100;
  for (const [khs, disease, certainty, d] of reports) {
    r += 17;
    await prisma.diseaseNotification.create({ data: { reference: `NOT-${r}`, disease, certainty, patientId: pts[khs]!, facilityId: rizgary.id, reportedById: drAso.id, governorate: govOf(khs), onsetDate: daysAgo(d + 2), createdAt: daysAgo(d) } });
  }
  console.log('National demo data loaded: Rizgary hospital (doctor KRG-MD-30115), radiologist KRG-RD-60231, Ministry KRG-MOH-00001.');
}

/** Health measurements, vaccinations and 12 weeks of activity, so trends and coverage have something to show. Idempotent. */
async function seedHealth() {
  const barz = await prisma.patient.findUnique({ where: { khsId: 'KH-100234' } });
  if (!barz || (await prisma.observation.count({ where: { patientId: barz.id } }))) return;
  const ronaki = await prisma.facility.findFirst({ where: { name: { contains: 'Ronaki' } } });
  const hemin = await prisma.clinician.findFirst({ where: { licenceNumber: 'KRG-MD-10233' } });
  const day = 86400_000;
  const ago = (d: number) => new Date(Date.now() - d * day);
  // Barz: blood pressure coming down on amlodipine, weight falling, HbA1c improving.
  const visits: [number, number, number, number, number, number, number][] = [
    // days ago, sys, dia, pulse, weight, glucose, hba1c
    [360, 156, 98, 84, 91.4, 148, 7.6], [300, 151, 95, 82, 90.6, 139, 7.4], [240, 146, 93, 80, 89.8, 131, 7.1], [180, 141, 90, 78, 88.9, 127, 6.9],
    [120, 138, 88, 76, 87.7, 122, 6.8], [75, 135, 86, 75, 86.9, 118, 6.6], [30, 133, 84, 74, 86.2, 114, 6.5], [6, 131, 83, 72, 85.8, 112, 6.4],
  ];
  const rows = visits.flatMap(([d, sys, dia, pulse, wt, glu, a1c]) => {
    const takenAt = ago(d), base = { patientId: barz.id, takenAt, facilityId: ronaki?.id ?? null, clinicianId: hemin?.id ?? null };
    const r = [
      { ...base, code: 'BP_SYS', value: sys, unit: 'mmHg' }, { ...base, code: 'BP_DIA', value: dia, unit: 'mmHg' }, { ...base, code: 'PULSE', value: pulse, unit: 'bpm' },
      { ...base, code: 'WEIGHT', value: wt, unit: 'kg' }, { ...base, code: 'GLUCOSE', value: glu, unit: 'mg/dL' },
    ];
    if (d % 60 === 0 || d === 6 || d === 75 || d === 360) r.push({ ...base, code: 'HBA1C', value: a1c, unit: '%' });
    return r;
  });
  rows.push({ patientId: barz.id, takenAt: ago(6), facilityId: ronaki?.id ?? null, clinicianId: hemin?.id ?? null, code: 'HEIGHT', value: 176, unit: 'cm' });
  rows.push({ patientId: barz.id, takenAt: ago(6), facilityId: ronaki?.id ?? null, clinicianId: hemin?.id ?? null, code: 'SPO2', value: 98, unit: '%' });
  rows.push({ patientId: barz.id, takenAt: ago(30), facilityId: ronaki?.id ?? null, clinicianId: hemin?.id ?? null, code: 'CHOLESTEROL', value: 212, unit: 'mg/dL' });
  rows.push({ patientId: barz.id, takenAt: ago(200), facilityId: ronaki?.id ?? null, clinicianId: hemin?.id ?? null, code: 'CHOLESTEROL', value: 238, unit: 'mg/dL' });
  await prisma.observation.createMany({ data: rows });

  // Vaccinations: Aram (5 years) is missing his 4-year boosters; a set of babies across the region.
  const give = async (patientId: string, dob: Date, skip: (v: string, d: number, age: number) => boolean, facilityId: string | null) => {
    const ageDays = (Date.now() - dob.getTime()) / day;
    const data = EPI.filter((e) => e.ageDays <= ageDays && !skip(e.vaccine, e.dose, e.ageDays)).map((e) => ({ patientId, vaccine: e.vaccine, dose: e.dose, givenAt: new Date(dob.getTime() + (e.ageDays + 3) * day), facilityId, batchNo: `${e.vaccine}-${2020 + Math.floor(e.ageDays / 365)}-${e.dose}` }));
    if (data.length) await prisma.immunisation.createMany({ data, skipDuplicates: true });
  };
  const aram = await prisma.patient.findUnique({ where: { khsId: 'KH-101342' } });
  if (aram) await give(aram.id, aram.dateOfBirth, (v, _d, age) => age >= 1400, ronaki?.id ?? null);
  const lana = await prisma.patient.findUnique({ where: { khsId: 'KH-100871' } });
  if (lana) await give(lana.id, lana.dateOfBirth, () => false, ronaki?.id ?? null);
  const centres = await prisma.facility.findMany({ where: { kind: 'HEALTH_CENTRE' } });
  const babies: [string, string, string, string, number, string][] = [
    // name, Sorani, Arabic, governorate, age in days, what is missing
    ['Rozh Sherzad', 'ڕۆژ شێرزاد', 'روژ شيرزاد', 'Erbil', 40, ''],
    ['Dilnya Hemn', 'دڵنیا هێمن', 'دلنيا هيمن', 'Erbil', 130, ''],
    ['Ahmad Karwan', 'ئەحمەد کاروان', 'أحمد كاروان', 'Erbil', 200, 'PCV3'],
    ['Lavin Saman', 'لاڤین سامان', 'لافين سامان', 'Sulaymaniyah', 75, ''],
    ['Hoshyar Ari', 'هۆشیار ئاری', 'هوشيار آري', 'Sulaymaniyah', 300, 'MEASLES'],
    ['Zhyar Bakr', 'ژیار بەکر', 'ژيار بكر', 'Sulaymaniyah', 420, ''],
    ['Naz Rebin', 'ناز ڕێبین', 'ناز ريبين', 'Duhok', 160, 'HEXA2'],
    ['Ali Farhad', 'عەلی فەرهاد', 'علي فرهاد', 'Duhok', 590, 'MMR2'],
    ['Shene Omed', 'شنە ئومێد', 'شنه أوميد', 'Halabja', 250, ''],
    ['Rawa Kamaran', 'ڕاوە کامەران', 'راوة كامران', 'Garmiyan', 100, 'ALL2M'],
    ['Hana Diyar', 'هانا دیار', 'هانا ديار', 'Raparin', 380, 'MMR1'],
    ['Sardar Yasin', 'سەردار یاسین', 'سردار ياسين', 'Raparin', 20, ''],
  ];
  let seq = 102001;
  for (const [name, ckb, ar, gov, age, missing] of babies) {
    const dob = ago(age);
    const p = await prisma.patient.create({ data: { khsId: `KH-${seq++}`, fullName: name, fullNameCkb: ckb, fullNameAr: ar, dateOfBirth: dob, sex: seq % 2 ? 'Female' : 'Male', governorate: gov, city: gov === 'Raparin' ? 'Ranya' : gov === 'Garmiyan' ? 'Kalar' : gov, bloodType: 'O+' } });
    const centre = centres.find((c) => c.governorate === gov) ?? centres[0];
    await give(p.id, dob, (v, d, a) => missing === `${v}${d}` || (missing === 'ALL2M' && a >= 60) || (missing === 'PCV3' && v === 'PCV' && d === 3) || (missing === 'MEASLES' && v === 'MEASLES') || (missing === 'MMR2' && v === 'MMR' && d === 2) || (missing === 'MMR1' && v === 'MMR'), centre?.id ?? null);
  }

  // 12 weeks of activity so the Ministry trends are meaningful.
  const rizgary = await prisma.facility.findFirst({ where: { name: 'Rizgary Teaching Hospital' } });
  const drAso = await prisma.clinician.findFirst({ where: { licenceNumber: 'KRG-MD-30115' } });
  const pts = await prisma.patient.findMany({ where: { khsId: { in: ['KH-100610', 'KH-100611', 'KH-100612', 'KH-100613', 'KH-100614', 'KH-100615', 'KH-100616', 'KH-100617'] } } });
  const govs = ['Erbil', 'Sulaymaniyah', 'Duhok', 'Halabja', 'Garmiyan', 'Raparin'];
  const diseases = ['Brucellosis', 'Leishmaniasis', 'Typhoid fever', 'Hepatitis A', 'Crimean-Congo haemorrhagic fever', 'Measles', 'Tuberculosis', 'Scabies outbreak'];
  if (rizgary && drAso && pts.length) {
    const reportedFrom = await prisma.facility.findMany({ where: { kind: { in: ['HOSPITAL', 'HEALTH_CENTRE'] } } });
    const dn = [];
    for (let w = 12; w >= 1; w--) {
      const n = 3 + ((w * 7) % 6) + (w < 4 ? 4 : 0);
      for (let i = 0; i < n; i++) {
        const gov = govs[(w + i) % govs.length]!;
        const f = reportedFrom.find((x) => x.governorate === gov) ?? rizgary;
        dn.push({ reference: `DN-${w}${i}${Math.floor(Math.random() * 9000) + 1000}`, patientId: pts[(w + i) % pts.length]!.id, facilityId: f.id, reportedById: drAso.id, disease: diseases[(w * 3 + i) % diseases.length]!, certainty: i % 3 ? 'CONFIRMED' : 'SUSPECTED', governorate: gov, createdAt: ago(w * 7 - (i % 6)) });
      }
    }
    await prisma.diseaseNotification.createMany({ data: dn as never });
    const ed = [];
    for (let d = 84; d >= 2; d--) {
      const n = 2 + (d % 4) + (d % 7 === 5 ? 3 : 0);
      for (let i = 0; i < n; i++) {
        const arrivedAt = new Date(ago(d).getTime() + i * 2.5 * 3600_000);
        ed.push({ reference: `ED-${d}${i}${Math.floor(Math.random() * 9000) + 1000}`, patientId: pts[(d + i) % pts.length]!.id, facilityId: rizgary.id, arrivalMode: i % 3 ? 'WALK_IN' : 'AMBULANCE', complaint: ['Chest pain for 1 hour', 'Dizziness', 'Cut to hand', 'Abdominal pain, vomiting', 'Child with cough and fever'][(d + i) % 5]!, triage: 2 + ((d + i) % 4), status: 'DISCHARGED', arrivedAt, seenAt: new Date(arrivedAt.getTime() + 40 * 60_000), seenById: drAso.id, outcomeAt: new Date(arrivedAt.getTime() + 3 * 3600_000), outcomeNote: 'Treated and discharged home.' });
      }
    }
    await prisma.edVisit.createMany({ data: ed as never });
  }
  console.log('Health measurements, vaccinations and 12 weeks of activity loaded.');
}

/**
 * The national facility register (demo): adds public hospitals, health centres, pharmacies, laboratories and
 * private clinics across all six governorates, and fills in services and opening for every facility.
 * Safe to run on every start: facilities are matched by slug and only missing ones are created.
 */
async function seedDirectory() {
  let lic = 5000;
  for (const f of DIRECTORY) {
    lic += 11;
    // Landline area codes: 066 Erbil, 053 Sulaymaniyah (and Halabja, Garmiyan, Raparin), 062 Duhok.
    const area = f.governorate === 'Erbil' ? '066' : f.governorate === 'Duhok' ? '062' : '053';
    const made = { licenceNumber: `MOH-${f.sector === 'PUBLIC' ? 'G' : 'P'}-${lic}`, phone: `${area} ${200 + (lic % 700)} ${1000 + (lic % 9000)}` };
    await prisma.facility.upsert({
      where: { slug: f.slug },
      update: { open24h: f.open24h, services: f.services, ...made },
      create: { ...f, ...made },
    });
  }
  for (const [slug, v] of Object.entries(EXISTING_SERVICES)) await prisma.facility.updateMany({ where: { slug }, data: v });
  // Earlier seed steps gave every facility the Erbil area code.
  await prisma.$executeRaw`UPDATE "Facility" SET phone = '062' || substr(phone, 4) WHERE phone LIKE '066 %' AND governorate = 'Duhok'`;
  await prisma.$executeRaw`UPDATE "Facility" SET phone = '053' || substr(phone, 4) WHERE phone LIKE '066 %' AND governorate IN ('Sulaymaniyah', 'Halabja', 'Garmiyan', 'Raparin')`;
  // Anything still without services gets the usual ones for its kind.
  const byKind: Record<FacilityKind, string[]> = {
    HOSPITAL: ['EMERGENCY', 'INPATIENT', 'OUTPATIENT', 'SURGERY', 'LAB', 'XRAY', 'PHARMACY'],
    HEALTH_CENTRE: ['GP', 'VACCINATION', 'ANTENATAL', 'CHRONIC', 'LAB'],
    CLINIC: ['OUTPATIENT', 'VIDEO'], PHARMACY: ['PRESCRIPTIONS'], LAB: ['LAB'], IMAGING: ['XRAY', 'ULTRASOUND'],
  };
  for (const kind of Object.keys(byKind) as FacilityKind[]) {
    await prisma.facility.updateMany({ where: { kind, services: { isEmpty: true } }, data: { services: byKind[kind], ...(kind === 'HOSPITAL' ? { open24h: true } : {}) } });
  }
}
