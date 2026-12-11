import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { initials } from '../common/format';

@Injectable()
export class MessagesService {
  constructor(private readonly prisma: PrismaService) {}

  async listForPatient(patientId: string) {
    const convos = await this.prisma.conversation.findMany({
      where: { patientId },
      include: { facility: true, messages: { orderBy: { sentAt: 'desc' }, take: 1 } },
    });
    const unread = await this.prisma.message.groupBy({
      by: ['conversationId'],
      where: { conversation: { patientId }, senderType: { not: 'PATIENT' }, readAt: null },
      _count: true,
    });
    const unreadBy = new Map(unread.map((u) => [u.conversationId, u._count]));
    return convos
      .map((c) => ({
        id: c.id,
        name: c.facility?.name ?? 'KHS',
        role: c.facility ? `${c.facility.typeLabel} · ${c.facility.city}` : 'Reminders and updates',
        initials: c.facility ? initials(c.facility.name) : 'KHS',
        canReply: c.canReply,
        unread: unreadBy.get(c.id) ?? 0,
        last: c.messages[0] ? { body: c.messages[0].body, sentAt: c.messages[0].sentAt } : null,
      }))
      .sort((a, b) => (b.last?.sentAt.getTime() ?? 0) - (a.last?.sentAt.getTime() ?? 0));
  }

  async threadForPatient(patientId: string, id: string) {
    const c = await this.prisma.conversation.findUnique({ where: { id }, include: { facility: true, messages: { orderBy: { sentAt: 'asc' } } } });
    if (!c || c.patientId !== patientId) throw new NotFoundException();
    await this.prisma.message.updateMany({ where: { conversationId: id, senderType: { not: 'PATIENT' }, readAt: null }, data: { readAt: new Date() } });
    return {
      id: c.id,
      name: c.facility?.name ?? 'KHS',
      canReply: c.canReply,
      messages: c.messages.map((m) => ({ id: m.id, mine: m.senderType === 'PATIENT', body: m.body, sentAt: m.sentAt })),
    };
  }

  async sendFromPatient(patientId: string, id: string, body: string) {
    const c = await this.prisma.conversation.findUnique({ where: { id } });
    if (!c || c.patientId !== patientId) throw new NotFoundException();
    if (!c.canReply) throw new ForbiddenException('You cannot reply to this message');
    const m = await this.prisma.message.create({ data: { conversationId: id, senderType: 'PATIENT', body } });
    await this.prisma.conversation.update({ where: { id }, data: { updatedAt: new Date() } });
    // TODO(phase 2): push "New message from [patient]" to the facility inbox. Never include content.
    return { id: m.id, mine: true, body: m.body, sentAt: m.sentAt };
  }
}
