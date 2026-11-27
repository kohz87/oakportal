import type { Prisma } from "../../../src/generated/prisma/client";
import { ActorType, AuditChannel } from "../../../src/generated/prisma/client";

export const SETUP_ACTOR_NAME = "First-admin setup";

export interface SetupAuditInput {
  workspaceId: string;
  action: string;
  resource: string;
  resourceId: string;
  summary: string;
  after?: Prisma.InputJsonValue;
}

// Writes the same columns as writeAudit. It is written out here so this script never loads the app's database client.
export async function writeSetupAudit(tx: Prisma.TransactionClient, input: SetupAuditInput): Promise<void> {
  await tx.auditLog.create({
    data: {
      workspaceId: input.workspaceId,
      actorType: ActorType.SYSTEM,
      actorId: null,
      actorName: SETUP_ACTOR_NAME,
      channel: AuditChannel.SYSTEM,
      action: input.action,
      resource: input.resource,
      resourceId: input.resourceId,
      summary: input.summary,
      after: input.after,
    },
  });
}
