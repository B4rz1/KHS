import type { Prisma } from '../generated/prisma/client';

/** Send the patient a message from a facility (opens a conversation if there is none). */
export async function messagePatient(tx: Prisma.TransactionClient, patientId: string, facilityId: string, clinicianId: string | null, body: string) {
  const convo =
    (await tx.conversation.findFirst({ where: { patientId, facilityId } })) ??
    (await tx.conversation.create({ data: { patientId, facilityId } }));
  await tx.message.create({ data: { conversationId: convo.id, senderType: 'FACILITY', senderClinicianId: clinicianId, body } });
  await tx.conversation.update({ where: { id: convo.id }, data: { updatedAt: new Date() } });
}

/** Patient summary used across staff screens. */
export function patientBrief(p: { id: string; fullName: string; khsId: string; dateOfBirth: Date; sex: string }) {
  return { id: p.id, fullName: p.fullName, khsId: p.khsId, dateOfBirth: p.dateOfBirth.toISOString().slice(0, 10), sex: p.sex };
}
