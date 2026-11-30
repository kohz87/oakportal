import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import type { AuditClient } from "./audit-client";
import { auditActorType } from "./audit-actor-type";
import { auditChannel } from "./audit-channel";
import { agentActSummary } from "./agent-act-summary";

export type AuditInput = {
  action: string;
  resource: string;
  resourceId?: string;
  summary: string;
  // Pass this when the caller already has the name (for example a system job). Otherwise it is looked up.
  actorName?: string;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
  proposalId?: string;
};

// Call inside the same transaction as the change it records. An entry is never skipped silently.
export async function writeAudit(tx: AuditClient, ctx: Ctx, input: AuditInput): Promise<void> {
  // ctx.actorName (set by requireCtx and the system ctx) avoids a lookup through the base client, which would take a second
  // pool connection while the caller's transaction holds one.
  let actorName = input.actorName ?? ctx.actorName;
  if (actorName === undefined) {
    if (ctx.userId === null) throw new Error("Cannot write audit entry: ctx has no user and no actorName.");
    // Raw client on purpose: User is an identity table, not readable through the scoped client. Name only.
    const actor = await db.user.findUnique({ where: { id: ctx.userId }, select: { name: true } });
    if (!actor) {
      throw new Error("Cannot write audit entry: actor " + ctx.userId + " does not exist.");
    }
    actorName = actor.name;
  }
  await tx.auditLog.create({
    data: {
      workspaceId: ctx.workspaceId,
      actorType: auditActorType(ctx.actor),
      actorId: ctx.userId,
      actorName,
      channel: auditChannel(ctx.channel),
      action: input.action,
      resource: input.resource,
      resourceId: input.resourceId ?? null,
      summary: agentActSummary(ctx, input.summary),
      before: input.before,
      after: input.after,
      proposalId: input.proposalId ?? null,
      ip: ctx.ip ?? null,
    },
  });
}
