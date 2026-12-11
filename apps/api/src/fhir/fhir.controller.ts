import { Controller, ForbiddenException, Get, Header, Module, NotFoundException, Param, ParseUUIDPipe, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ClientIp, ClinicianOnly, CurrentUser, Public } from '../auth/decorators';
import type { AuthUser } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { ClinicianModule } from '../clinician/clinician.module';
import { ClinicianService } from '../clinician/clinician.service';
import { CLINICAL, StaffRoleGuard, StaffRoles } from '../staff/staff-role.guard';

const SYS = 'https://khs.krd/fhir';
const FHIR = 'application/fhir+json; charset=utf-8';
const bundle = (entries: object[]) => ({ resourceType: 'Bundle', type: 'searchset', total: entries.length, entry: entries.map((resource) => ({ resource })) });
const LOINC_LIKE = (text: string) => ({ text });

/**
 * HL7 FHIR R4 interface, so hospital systems, laboratory analysers, PACS and the Ministry's
 * DHIS2 can exchange data with KHS in the international standard.
 * Read-only for now; same access rules as the clinician app (care relationship, audited).
 */
@ApiTags('fhir')
@ApiBearerAuth()
@Controller('fhir')
export class FhirController {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService, private readonly clinician: ClinicianService) {}

  @Public()
  @Get('metadata')
  @Header('content-type', FHIR)
  metadata() {
    const res = (type: string, search: string[] = []) => ({ type, interaction: [{ code: 'read' }, { code: 'search-type' }], searchParam: search.map((name) => ({ name, type: 'token' })) });
    return {
      resourceType: 'CapabilityStatement', status: 'active', date: '2026-12-11', kind: 'instance', fhirVersion: '4.0.1', format: ['json'],
      software: { name: 'KHS: Kurdistan Health System' },
      rest: [{ mode: 'server', security: { description: 'Bearer token from KHS staff sign-in. Access needs a care relationship and is audited.' },
        resource: [res('Patient', ['identifier']), res('Observation', ['patient']), res('MedicationRequest', ['patient']), res('ServiceRequest', ['patient']), res('DiagnosticReport', ['patient']), res('Encounter', ['patient']), res('Organization')] }],
    };
  }

  private async allowed(user: AuthUser, patientId: string, ip?: string) {
    if (!(await this.clinician.hasCareRelationship(user, patientId))) throw new ForbiddenException('No care relationship with this patient');
    await this.audit.record({ actor: user, action: 'fhir-read', resource: 'patient', resourceId: patientId, patientId, ip });
  }

  private patientResource(p: { id: string; khsId: string; fullName: string; fullNameCkb: string | null; fullNameAr: string | null; sex: string; dateOfBirth: Date; phone: string | null; city: string | null; governorate: string | null; nationalIdNumber: string | null }) {
    return {
      resourceType: 'Patient', id: p.id,
      identifier: [{ system: `${SYS}/khs-number`, value: p.khsId }, ...(p.nationalIdNumber ? [{ system: 'https://iraq.gov/national-id', value: p.nationalIdNumber }] : [])],
      name: [{ use: 'official', text: p.fullName }, ...(p.fullNameCkb ? [{ text: p.fullNameCkb, extension: [{ url: 'http://hl7.org/fhir/StructureDefinition/language', valueCode: 'ckb' }] }] : []), ...(p.fullNameAr ? [{ text: p.fullNameAr, extension: [{ url: 'http://hl7.org/fhir/StructureDefinition/language', valueCode: 'ar' }] }] : [])],
      gender: /^f/i.test(p.sex) ? 'female' : /^m/i.test(p.sex) ? 'male' : 'unknown', birthDate: p.dateOfBirth.toISOString().slice(0, 10),
      telecom: p.phone ? [{ system: 'phone', value: p.phone }] : [], address: [{ city: p.city ?? undefined, state: p.governorate ?? undefined, country: 'IQ' }],
    };
  }

  @ClinicianOnly() @StaffRoles(...CLINICAL) @UseGuards(StaffRoleGuard)
  @Get('Patient/:id') @Header('content-type', FHIR)
  async patient(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @ClientIp() ip?: string) {
    const p = await this.prisma.patient.findUnique({ where: { id } });
    if (!p) throw new NotFoundException();
    await this.allowed(u, id, ip);
    return this.patientResource(p);
  }

  @ClinicianOnly() @StaffRoles(...CLINICAL) @UseGuards(StaffRoleGuard)
  @Get('Patient') @Header('content-type', FHIR)
  async patientSearch(@CurrentUser() u: AuthUser, @Query('identifier') identifier = '', @ClientIp() ip?: string) {
    const value = identifier.split('|').pop()!.trim().toUpperCase();
    const p = value ? await this.prisma.patient.findFirst({ where: { OR: [{ khsId: value }, { nationalIdNumber: value }] } }) : null;
    if (!p || !(await this.clinician.hasCareRelationship(u, p.id))) return bundle([]);
    await this.allowed(u, p.id, ip);
    return bundle([this.patientResource(p)]);
  }

  @ClinicianOnly() @StaffRoles(...CLINICAL) @UseGuards(StaffRoleGuard)
  @Get('Observation') @Header('content-type', FHIR)
  async observations(@CurrentUser() u: AuthUser, @Query('patient') patient = '', @ClientIp() ip?: string) {
    const pid = patient.replace(/^Patient\//, '');
    await this.allowed(u, pid, ip);
    const orders = await this.prisma.labOrder.findMany({ where: { patientId: pid, status: 'RESULTED' }, orderBy: { resultedAt: 'desc' }, take: 50 });
    const obs = orders.flatMap((o) => ((o.results ?? []) as { test: string; value: string; unit?: string; range?: string; flag: string }[]).map((r, i) => ({
      resourceType: 'Observation', id: `${o.id}-${i}`, status: 'final', category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'laboratory' }] }],
      code: LOINC_LIKE(r.test), subject: { reference: `Patient/${pid}` }, effectiveDateTime: (o.sampleTakenAt ?? o.createdAt).toISOString(), issued: o.resultedAt?.toISOString(),
      ...(Number.isFinite(Number(r.value)) ? { valueQuantity: { value: Number(r.value), unit: r.unit } } : { valueString: r.value }),
      referenceRange: r.range ? [{ text: r.range }] : undefined,
      interpretation: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation', code: { NORMAL: 'N', LOW: 'L', HIGH: 'H', ABNORMAL: 'A' }[r.flag] ?? 'A' }] }],
      identifier: [{ system: `${SYS}/lab-order`, value: o.reference }],
    })));
    return bundle(obs);
  }

  @ClinicianOnly() @StaffRoles(...CLINICAL) @UseGuards(StaffRoleGuard)
  @Get('MedicationRequest') @Header('content-type', FHIR)
  async meds(@CurrentUser() u: AuthUser, @Query('patient') patient = '', @ClientIp() ip?: string) {
    const pid = patient.replace(/^Patient\//, '');
    await this.allowed(u, pid, ip);
    const rx = await this.prisma.prescription.findMany({ where: { patientId: pid }, include: { prescriber: true }, orderBy: { createdAt: 'desc' }, take: 100 });
    return bundle(rx.map((r) => ({
      resourceType: 'MedicationRequest', id: r.id, status: r.status === 'ACTIVE' ? 'active' : 'completed', intent: 'order', subject: { reference: `Patient/${pid}` },
      medicationCodeableConcept: { text: r.medicationName }, authoredOn: r.createdAt.toISOString(), requester: r.prescriber ? { display: r.prescriber.fullName } : undefined,
      dosageInstruction: [{ text: [r.dose, r.instructions].filter(Boolean).join('. ') }], dispenseRequest: { quantity: { unit: r.quantity } },
    })));
  }

  @ClinicianOnly() @StaffRoles(...CLINICAL) @UseGuards(StaffRoleGuard)
  @Get('ServiceRequest') @Header('content-type', FHIR)
  async services(@CurrentUser() u: AuthUser, @Query('patient') patient = '', @ClientIp() ip?: string) {
    const pid = patient.replace(/^Patient\//, '');
    await this.allowed(u, pid, ip);
    const [labs, scans, refs] = await Promise.all([
      this.prisma.labOrder.findMany({ where: { patientId: pid }, include: { lab: true, orderedBy: true } }),
      this.prisma.imagingOrder.findMany({ where: { patientId: pid }, include: { centre: true, orderedBy: true } }),
      this.prisma.referral.findMany({ where: { patientId: pid }, include: { toFacility: true, fromClinician: true } }),
    ]);
    const st = (s: string) => (['RESULTED', 'REPORTED', 'ACCEPTED'].includes(s) ? 'completed' : ['CANCELLED', 'DECLINED'].includes(s) ? 'revoked' : 'active');
    return bundle([
      ...labs.map((o) => ({ resourceType: 'ServiceRequest', id: o.id, identifier: [{ system: `${SYS}/lab-order`, value: o.reference }], status: st(o.status), intent: 'order', priority: o.priority.toLowerCase(), category: [{ text: 'Laboratory' }], code: { text: o.tests.join(', ') }, subject: { reference: `Patient/${pid}` }, authoredOn: o.createdAt.toISOString(), requester: { display: o.orderedBy.fullName }, performer: [{ display: o.lab.name }], note: o.clinicalNotes ? [{ text: o.clinicalNotes }] : undefined })),
      ...scans.map((o) => ({ resourceType: 'ServiceRequest', id: o.id, identifier: [{ system: `${SYS}/imaging-order`, value: o.reference }], status: st(o.status), intent: 'order', priority: o.priority.toLowerCase(), category: [{ text: 'Imaging' }], code: { text: `${o.modality} ${o.bodyPart}` }, subject: { reference: `Patient/${pid}` }, authoredOn: o.createdAt.toISOString(), requester: { display: o.orderedBy.fullName }, performer: [{ display: o.centre.name }], reasonCode: [{ text: o.clinicalQuestion }] })),
      ...refs.map((r) => ({ resourceType: 'ServiceRequest', id: r.id, identifier: [{ system: `${SYS}/referral`, value: r.reference }], status: st(r.status), intent: 'order', priority: r.urgency.toLowerCase(), category: [{ text: 'Referral' }], code: { text: r.specialty }, subject: { reference: `Patient/${pid}` }, authoredOn: r.createdAt.toISOString(), requester: { display: r.fromClinician.fullName }, performer: [{ display: r.toFacility.name }], reasonCode: [{ text: r.reason }] })),
    ]);
  }

  @ClinicianOnly() @StaffRoles(...CLINICAL) @UseGuards(StaffRoleGuard)
  @Get('DiagnosticReport') @Header('content-type', FHIR)
  async reports(@CurrentUser() u: AuthUser, @Query('patient') patient = '', @ClientIp() ip?: string) {
    const pid = patient.replace(/^Patient\//, '');
    await this.allowed(u, pid, ip);
    const scans = await this.prisma.imagingOrder.findMany({ where: { patientId: pid, status: 'REPORTED' }, include: { centre: true, reportedBy: true } });
    return bundle(scans.map((o) => ({
      resourceType: 'DiagnosticReport', id: o.id, status: 'final', category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/v2-0074', code: 'RAD' }] }], code: { text: `${o.modality} ${o.bodyPart}` },
      subject: { reference: `Patient/${pid}` }, effectiveDateTime: o.performedAt?.toISOString(), issued: o.reportedAt?.toISOString(), performer: [{ display: o.centre.name }], resultsInterpreter: o.reportedBy ? [{ display: o.reportedBy.fullName }] : undefined,
      conclusion: o.impression, presentedForm: [{ contentType: 'text/plain', data: Buffer.from(`${o.findings ?? ''}\n\n${o.impression ?? ''}`).toString('base64') }],
    })));
  }

  @ClinicianOnly() @StaffRoles(...CLINICAL) @UseGuards(StaffRoleGuard)
  @Get('Encounter') @Header('content-type', FHIR)
  async encounters(@CurrentUser() u: AuthUser, @Query('patient') patient = '', @ClientIp() ip?: string) {
    const pid = patient.replace(/^Patient\//, '');
    await this.allowed(u, pid, ip);
    const [adm, ed] = await Promise.all([
      this.prisma.admission.findMany({ where: { patientId: pid }, include: { facility: true, ward: true } }),
      this.prisma.edVisit.findMany({ where: { patientId: pid }, include: { facility: true } }),
    ]);
    return bundle([
      ...adm.map((a) => ({ resourceType: 'Encounter', id: a.id, status: a.status === 'ADMITTED' ? 'in-progress' : 'finished', class: { system: 'http://terminology.hl7.org/CodeSystem/v3-ActCode', code: 'IMP' }, subject: { reference: `Patient/${pid}` }, period: { start: a.admittedAt.toISOString(), end: a.dischargedAt?.toISOString() }, serviceProvider: { display: a.facility.name }, location: [{ location: { display: a.ward.name } }], reasonCode: [{ text: a.reason }] })),
      ...ed.map((v) => ({ resourceType: 'Encounter', id: v.id, status: ['WAITING', 'IN_TREATMENT'].includes(v.status) ? 'in-progress' : 'finished', class: { system: 'http://terminology.hl7.org/CodeSystem/v3-ActCode', code: 'EMER' }, priority: v.triage ? { text: `Triage ${v.triage}` } : undefined, subject: { reference: `Patient/${pid}` }, period: { start: v.arrivedAt.toISOString(), end: v.outcomeAt?.toISOString() }, serviceProvider: { display: v.facility.name }, reasonCode: [{ text: v.complaint }] })),
    ]);
  }

  @ClinicianOnly()
  @Get('Organization') @Header('content-type', FHIR)
  async organizations() {
    const rows = await this.prisma.facility.findMany({ where: { active: true }, orderBy: { name: 'asc' } });
    return bundle(rows.map((f) => ({ resourceType: 'Organization', id: f.id, active: f.active, identifier: f.licenceNumber ? [{ system: `${SYS}/facility-licence`, value: f.licenceNumber }] : [], type: [{ text: f.typeLabel }], name: f.name, telecom: f.phone ? [{ system: 'phone', value: f.phone }] : [], address: [{ text: f.address ?? undefined, city: f.city, state: f.governorate, country: 'IQ' }] })));
  }
}

@Module({ imports: [ClinicianModule], controllers: [FhirController] })
export class FhirModule {}
