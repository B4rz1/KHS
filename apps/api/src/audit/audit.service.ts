import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../auth/auth.types';

export interface AuditInput {
  actor?: AuthUser | null;
  action: 'read' | 'create' | 'update' | 'cancel' | 'login' | 'decide' | 'message' | 'break-glass' | 'sample' | 'result' | 'prescribe' | 'order-lab' | 'refer' | 'accept-referral' | 'decline-referral' | 'dispense' | 'hand-over' | 'schedule' | 'perform' | 'report' | 'order-imaging' | 'triage' | 'admit' | 'discharge' | 'notify' | 'stock' | 'register' | 'recall' | 'fhir-read' | 'create-staff' | 'observe' | 'immunise' | 'consent';
  resource: string;
  resourceId?: string;
  patientId?: string;
  ip?: string;
  reason?: string;
}

/** Writes an append-only audit row for every access to patient data. */
@Injectable()
export class AuditService {
  private readonly log = new Logger('Audit');
  constructor(private readonly prisma: PrismaService) {}

  async record(e: AuditInput): Promise<void> {
    try {
      await this.prisma.auditEvent.create({
        data: {
          actorType: e.actor?.accountType ?? 'anonymous',
          actorId: e.actor?.userId ?? null,
          action: e.action,
          resource: e.resource,
          resourceId: e.resourceId ?? null,
          patientId: e.patientId ?? null,
          ip: e.ip ?? null,
          reason: e.reason ?? null,
        },
      });
    } catch (err) {
      // Never break the request because of audit, but make it loud.
      this.log.error(`Audit write failed: ${(err as Error).message}`);
    }
  }
}
