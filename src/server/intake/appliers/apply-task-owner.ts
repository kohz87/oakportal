import { AppError, ConflictError, NotFoundError } from "@/lib/errors";
import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { updateTask } from "@/server/tasks/update-task";
import type { FieldForApply, ProposalForApply } from "./intake-applier";
import { TASK_OWNER_KEY } from "./agent-write-field-keys";
import { readAcceptedValue } from "./read-accepted-value";
import { readChangeValue } from "./read-change-value";

// Applies an accepted owner change as the approving person. Refuses when the task's owner is no longer the owner the agent saw.
export async function applyTaskOwner(ctx: Ctx, proposal: ProposalForApply, fields: readonly FieldForApply[]): Promise<void> {
  const taskId = readChangeValue(proposal.changes, "taskId");
  const fromOwnerId = readChangeValue(proposal.changes, "fromOwnerId");
  const accepted = readAcceptedValue(fields, TASK_OWNER_KEY);
  const ownerId = typeof accepted === "object" && accepted !== null && "ownerId" in accepted ? accepted.ownerId : undefined;
  if (typeof taskId !== "string" || (ownerId !== null && typeof ownerId !== "string")) {
    throw new AppError("This task proposal has no owner change to apply.", "CHANGES_INVALID", 422);
  }
  const task = await getScopedDb(ctx).task.findFirst({ where: { id: taskId, deletedAt: null }, select: { ownerId: true } });
  if (!task) throw new NotFoundError("This task was not found.");
  if ((task.ownerId ?? null) !== (fromOwnerId ?? null)) {
    throw new ConflictError("This task's owner changed after the proposal was made. Propose the change again.");
  }
  await updateTask(ctx, { taskId, ownerId });
}
