import { type AuditActorType, type Prisma, type PrismaClient } from "@prisma/client";

export interface AuditEvent {
  organizationId: string;
  actorType: AuditActorType;
  hrUserId?: string;
  actorTelegramId?: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Prisma.InputJsonValue;
}

export class AuditService {
  public constructor(private readonly prisma: PrismaClient) {}

  public async record(event: AuditEvent): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        organizationId: event.organizationId,
        actorType: event.actorType,
        action: event.action,
        entityType: event.entityType,
        entityId: event.entityId,
        ...(event.hrUserId === undefined ? {} : { hrUserId: event.hrUserId }),
        ...(event.actorTelegramId === undefined ? {} : { actorTelegramId: event.actorTelegramId }),
        ...(event.metadata === undefined ? {} : { metadata: event.metadata }),
      },
    });
  }
}
