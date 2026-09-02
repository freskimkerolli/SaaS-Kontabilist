import { prisma } from "@/lib/prisma";

type AuditActor = { id: string; name?: string | null; email?: string | null };

export async function logAudit(params: {
  firmId: string;
  actor: AuditActor;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
}) {
  await prisma.auditLog.create({
    data: {
      firmId: params.firmId,
      actorId: params.actor.id,
      actorName: params.actor.name || params.actor.email || "Përdorues",
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      summary: params.summary,
    },
  });
}
