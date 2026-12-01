import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { taskStatusData } from "@/server/tasks/task-status-data";
import { previousTaskStatus } from "@/server/tasks/previous-task-status";
import { nextTaskStatus } from "@/server/tasks/task-transitions";
import type { FieldForApply, ProposalForApply } from "./intake-applier";
import { TASK_CANCEL_REASON_KEY, TASK_FAILURE_REASON_KEY, TASK_STATUS_KEY } from "./agent-write-field-keys";
import { readAcceptedValue } from "./read-accepted-value";
import { readTaskStatusChange } from "./read-task-status-change";

export const NO_CANCEL_REASON = "No reason given (proposal made before reasons were required)";
export const CANCEL_REASON_NOT_ACCEPTED = "Reason not accepted by the approver";
const STALE = "This task changed after the proposal was made. Propose the change again.";

// Applies an accepted task-status change as the approving person. The stale check and the change share one
// transaction: the status is re-read with the stages, and the update only matches while the status is still the
// "from" status the proposal saw (a conditional update, so a concurrent change makes it match nothing and it refuses).
export async function applyTaskStatus(ctx: Ctx, proposal: ProposalForApply, fields: readonly FieldForApply[]): Promise<void> {
  const change = readTaskStatusChange(proposal.changes);
  const target = readAcceptedValue(fields, TASK_STATUS_KEY);
  if (typeof target !== "string") throw new ValidationError("The status change was not accepted.");
  // The failure reason written on the task is the accepted field the approver saw, never the unseen text in the changes.
  const reasonValue = readAcceptedValue(fields, TASK_FAILURE_REASON_KEY);
  if (change.action === "fail" && (typeof reasonValue !== "string" || reasonValue.trim() === "")) {
    throw new ValidationError("Accept the failure reason to mark this task as failed.");
  }
  const reason = typeof reasonValue === "string" ? reasonValue.trim().slice(0, 500) : null;
  // The cancellation reason written to the history is the accepted field the approver saw. A proposal made before reasons
  // were required has no such field, so it is approved with a plain note saying so; when the field was there and the approver
  // rejected it, the note says that instead.
  const cancelValue = readAcceptedValue(fields, TASK_CANCEL_REASON_KEY);
  const cancelReason =
    change.action === "cancel"
      ? typeof cancelValue === "string" && cancelValue.trim() !== ""
        ? cancelValue.trim().slice(0, 500)
        : change.reason
          ? CANCEL_REASON_NOT_ACCEPTED
          : NO_CANCEL_REASON
      : null;
  await requirePermission(ctx, "tasks", "update");
  await getScopedDb(ctx).$transaction(async (tx) => {
    const task = await tx.task.findFirst({
      where: { id: change.taskId, deletedAt: null },
      select: { status: true, title: true },
    });
    if (!task) throw new NotFoundError("This task was not found.");
    if (task.status !== change.fromStatus) throw new ConflictError(STALE);
    const stages = await tx.taskStage.findMany({ where: { taskId: change.taskId }, select: { status: true, isRequired: true, actionType: true, decision: true } });
    const previous = change.action === "resume" ? await previousTaskStatus(tx, change.taskId, task.status) : null;
    const status = nextTaskStatus(task.status, change.action, stages, previous);
    if (status !== target) {
      throw new ConflictError("The stages of this task changed after the proposal was made. Propose the change again.");
    }
    const result = await tx.task.updateMany({
      where: { id: change.taskId, deletedAt: null, status: change.fromStatus },
      data: taskStatusData(status, reason, new Date()),
    });
    if (result.count !== 1) throw new ConflictError(STALE);
    await writeAudit(tx, ctx, {
      action: "TASK_STATUS_CHANGED",
      resource: "tasks",
      resourceId: change.taskId,
      summary: "Changed task " + task.title + " to " + status + (cancelReason ? ". Reason: " + cancelReason : ""),
      before: { status: task.status },
      after: {
        status,
        ...(status === "FAILED" ? { failureReason: reason } : {}),
        ...(cancelReason ? { cancellationReason: cancelReason } : {}),
      },
    });
  });
}
