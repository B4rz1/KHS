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

async function main() {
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
    return;
  }
  await seedBase();
  await seedPortals();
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
