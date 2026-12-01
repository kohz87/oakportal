import type { Prisma } from "../../../src/generated/prisma/client";
import { ActorType, AuditChannel } from "../../../src/generated/prisma/client";

export const REPAIR_ACTOR_NAME = "Billing duplicate repair";

// Writes the same columns as writeAudit, taking the repair's own transaction client so the audit row commits or rolls back with the
// cancellations. One row per workspace: the rows kept and cancelled in each group, as ids only.
export async function writeRepairAudit(
  tx: Prisma.TransactionClient,
  workspaceId: string,
  cancelled: number,
  groups: { keepId: string; cancelIds: string[] }[],
): Promise<void> {
  await tx.auditLog.create({
    data: {
      workspaceId,
      actorType: ActorType.SYSTEM,
      actorId: null,
      actorName: REPAIR_ACTOR_NAME,
      channel: AuditChannel.SYSTEM,
      action: "BILLING_DUPLICATES_CANCELLED",
      resource: "billing",
      resourceId: workspaceId,
      summary: "Cancelled " + cancelled + " repeated open billing rows in " + groups.length + " groups",
      after: { cancelled, groups },
    },
  });
}
