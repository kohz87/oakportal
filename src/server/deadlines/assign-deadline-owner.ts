import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { proposeServiceChange } from "@/server/client-services/propose-service-change";
import { findDeadlineOrThrow } from "./find-deadline-or-throw";
import { assignOwnerSchema } from "./schemas";

// Sets the monitoring owner of an occurrence. The owner must be a member of this workspace.
export async function assignDeadlineOwner(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(assignOwnerSchema, input);
  await requirePermission(ctx, "deadlines", "update");
  const scoped = getScopedDb(ctx);
  const before = await findDeadlineOrThrow(scoped, data.deadlineId);
  if (data.ownerUserId) {
    const names = await loadUserNames(ctx, [data.ownerUserId]);
    if (!names.has(data.ownerUserId)) {
      throw new ValidationError("Owner must be a member of this workspace.", { ownerUserId: ["Not a workspace member."] });
    }
  }
  if (ctx.actor === "agent") {
    return proposeServiceChange(
      ctx,
      "deadlines",
      { operation: "ASSIGN_OWNER", deadlineId: data.deadlineId, ownerUserId: data.ownerUserId },
      "Drafted by " + (ctx.actorName ?? "agent") + ": assign owner of " + before.milestoneKey + " deadline",
    );
  }
  return scoped.$transaction(async (tx) => {
    const row = await tx.deadlineOccurrence.update({
      where: { id: before.id },
      data: { monitoringOwnerId: data.ownerUserId },
    });
    await writeAudit(tx, ctx, {
      action: "DEADLINE_OWNER_ASSIGNED",
      resource: "deadlines",
      resourceId: row.id,
      summary: "Assigned owner of " + row.milestoneKey + " deadline",
      before: { monitoringOwnerId: before.monitoringOwnerId },
      after: { monitoringOwnerId: row.monitoringOwnerId },
    });
    return row;
  });
}
