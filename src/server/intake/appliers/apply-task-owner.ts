import { AppError, ConflictError, NotFoundError } from "@/lib/errors";
import { getScopedDb } from "@/lib/db/scoped";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { ensureTaskOwnerMember } from "@/server/tasks/ensure-task-owner-member";
import type { FieldForApply, ProposalForApply } from "./intake-applier";
import { TASK_OWNER_KEY } from "./agent-write-field-keys";
import { readAcceptedValue } from "./read-accepted-value";
import { readChangeValue } from "./read-change-value";

const STALE = "This task's owner changed after the proposal was made. Propose the change again.";

// Applies an accepted owner change as the approving person. The new owner must be an active member (checked first). The
// check and the change share one transaction: the update only matches while the owner is still the one the agent saw,
// so a person who reassigned the task in between is never overwritten.
export async function applyTaskOwner(ctx: Ctx, proposal: ProposalForApply, fields: readonly FieldForApply[]): Promise<void> {
  const taskId = readChangeValue(proposal.changes, "taskId");
  const fromOwnerId = readChangeValue(proposal.changes, "fromOwnerId");
  const accepted = readAcceptedValue(fields, TASK_OWNER_KEY);
  const ownerId = typeof accepted === "object" && accepted !== null && "ownerId" in accepted ? accepted.ownerId : undefined;
  if (typeof taskId !== "string" || (ownerId !== null && typeof ownerId !== "string")) {
    throw new AppError("This task proposal has no owner change to apply.", "CHANGES_INVALID", 422);
  }
  const from = typeof fromOwnerId === "string" ? fromOwnerId : null;
  await requirePermission(ctx, "tasks", "update");
  await ensureTaskOwnerMember(ctx, ownerId);
  await getScopedDb(ctx).$transaction(async (tx) => {
    const task = await tx.task.findFirst({ where: { id: taskId, deletedAt: null }, select: { ownerId: true, title: true } });
    if (!task) throw new NotFoundError("This task was not found.");
    if ((task.ownerId ?? null) !== from) throw new ConflictError(STALE);
    const result = await tx.task.updateMany({ where: { id: taskId, deletedAt: null, ownerId: from }, data: { ownerId } });
    if (result.count !== 1) throw new ConflictError(STALE);
    await writeAudit(tx, ctx, {
      action: "TASK_UPDATED",
      resource: "tasks",
      resourceId: taskId,
      summary: "Updated task " + task.title,
      before: { ownerId: from },
      after: { ownerId },
    });
  });
}
