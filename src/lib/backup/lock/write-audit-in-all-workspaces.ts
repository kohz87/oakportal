import type { Prisma } from "@/generated/prisma/client";
import type { AuditInput } from "@/lib/audit/write-audit";
import { auditActorType } from "@/lib/audit/audit-actor-type";
import { auditChannel } from "@/lib/audit/audit-channel";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";

export const OTHER_WORKSPACE_NOTE = " (changed from another workspace; the password covers every workspace)";

// The backup password covers the whole install, so its changes are recorded in every workspace and each Admin sees them in
// their own audit log. The workspace the change was made from keeps the plain summary; the others add a note that it was
// changed from another workspace. One INSERT ... SELECT writes them all (a workspace-by-workspace loop would be slow on a
// big install; the staff address is kept only in the workspace the change came from, the others get none); FOR SHARE keeps a workspace from being deleted while its row is written. Never pass the password, verifier or key in the audit input.
export async function writeAuditInAllWorkspaces(tx: Prisma.TransactionClient, ctx: Ctx, audit: AuditInput): Promise<void> {
  const actor = ctx.userId ? await db.user.findUnique({ where: { id: ctx.userId }, select: { name: true } }) : null;
  const actorName = audit.actorName ?? actor?.name ?? ctx.actorName;
  if (!actorName) throw new Error("Cannot write audit entry: no actor name.");
  const actorType = auditActorType(ctx.actor);
  const channel = auditChannel(ctx.channel);
  await tx.$executeRaw`
    INSERT INTO "AuditLog" ("id", "workspaceId", "actorType", "actorId", "actorName", "channel", "action", "resource", "resourceId", "summary", "ip")
    SELECT gen_random_uuid()::text, w."id", ${actorType}::"ActorType", ${ctx.userId}, ${actorName}, ${channel}::"AuditChannel",
      ${audit.action}, ${audit.resource}, ${audit.resourceId ?? null},
      CASE WHEN w."id" = ${ctx.workspaceId} THEN ${audit.summary} ELSE ${audit.summary + OTHER_WORKSPACE_NOTE} END,
      CASE WHEN w."id" = ${ctx.workspaceId} THEN ${ctx.ip ?? null} ELSE NULL END
    FROM "Workspace" w
    FOR SHARE OF w`;
}
