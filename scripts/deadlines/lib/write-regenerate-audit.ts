import { ActorType, AuditChannel, type PrismaClient } from "../../../src/generated/prisma/client";

export const REGENERATE_ACTOR_NAME = "Deadline regeneration";

// One audit row per workspace for an apply run: counts only. The per-service changes are audited by the reconcile itself.
export async function writeRegenerateAudit(
  db: PrismaClient,
  workspaceId: string,
  counts: { services: number; rulesAttached: number; created: number; linked: number; redated: number; cancelled: number; kept: number; failed: number },
): Promise<void> {
  await db.auditLog.create({
    data: {
      workspaceId,
      actorType: ActorType.SYSTEM,
      actorId: null,
      actorName: REGENERATE_ACTOR_NAME,
      channel: AuditChannel.SYSTEM,
      action: "DEADLINES_REGENERATED",
      resource: "deadlines",
      resourceId: workspaceId,
      summary: "Regenerated deadlines for " + counts.services + " services: " + counts.created + " added, " + counts.linked + " linked, " + counts.redated + " re-dated, " + counts.cancelled + " cancelled, " + counts.failed + " failed",
      after: counts,
    },
  });
}
