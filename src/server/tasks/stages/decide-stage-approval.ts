import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, PermissionError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { completeTaskStageInTx } from "../complete-task-stage-in-tx";
import { assertStageRunPerson } from "./assert-stage-run-person";
import { isStageApprover } from "./is-stage-approver";
import { loadRunnableStage } from "./load-runnable-stage";
import { decideApprovalSchema } from "./stage-run-schemas";

// Approval stage: the named approver (a member, or anyone holding a named role) approves or rejects, with a note. The
// stage records who and when. An approval completes the stage in the same transaction, under the approver's own ctx. A
// rejection keeps the stage open (status Waiting) with the decision and note on it, and the approver can decide again later.
// The decision is a conditional update that matches only a stage that is still open, so a reject racing an approve can never
// re-open a completed stage. When no approver is named, tasks:approve is needed. A person with tasks:approve may also
// "Decide as manager" (asManager) when someone else is named, for example when the approver has left; that is audited.
// Only a person decides: an agent is refused, never turned into a proposal, so no agent can approve its own work.
export async function decideStageApproval(ctx: Ctx, input: unknown): Promise<{ stageId: string; decision: "APPROVED" | "REJECTED"; completed: boolean }> {
  const data = parseOrThrow(decideApprovalSchema, input);
  await requirePermission(ctx, "tasks", "update");
  assertStageRunPerson(ctx);
  const { stage, task } = await loadRunnableStage(ctx, data.stageId, "APPROVAL");
  const named = isStageApprover(ctx, stage.actionConfig);
  const canApprove = named === "YES" ? true : await hasPermission(ctx, "tasks", "approve");
  if (named === "NO" && !(data.asManager === true && canApprove)) {
    throw new PermissionError(canApprove ? "You are not the approver of this stage. Use Decide as manager to decide it." : "You are not the approver of this stage.");
  }
  if (named === "UNNAMED" && !canApprove) throw new PermissionError("You do not have permission to approve this stage.");
  const override = named === "NO";
  const approved = data.decision === "APPROVED";
  const verb = (approved ? "Approved " : "Rejected ") + stage.name + " on " + task.title;
  await getScopedDb(ctx).$transaction(async (tx) => {
    const decided = await tx.taskStage.updateMany({
      where: { id: stage.id, status: { notIn: ["COMPLETED", "SKIPPED"] } },
      data: {
        decision: data.decision,
        decidedById: ctx.userId,
        decidedByName: ctx.actorName ?? null,
        decidedAt: new Date(),
        decisionNote: data.note ?? null,
        ...(approved ? {} : { status: "WAITING" as const }),
      },
    });
    if (decided.count !== 1) throw new ConflictError("This stage is already closed.");
    await writeAudit(tx, ctx, {
      action: approved ? "TASK_STAGE_APPROVED" : "TASK_STAGE_REJECTED",
      resource: "tasks",
      resourceId: task.id,
      summary: verb,
      before: { decision: stage.decision },
      after: { stageId: stage.id, decision: data.decision, note: data.note ?? null, ...(override ? { asManager: true } : {}) },
    });
    if (override) {
      await writeAudit(tx, ctx, {
        action: "TASK_STAGE_DECIDED_AS_MANAGER",
        resource: "tasks",
        resourceId: task.id,
        summary: "Decided as manager (not the named approver): " + verb,
        after: { stageId: stage.id, decision: data.decision },
      });
    }
    if (approved) await completeTaskStageInTx(tx, ctx, { stageId: stage.id });
  });
  return { stageId: stage.id, decision: data.decision, completed: approved };
}
