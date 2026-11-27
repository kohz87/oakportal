import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { PermissionError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertStageRunPerson } from "./assert-stage-run-person";
import { autoCompleteStage } from "./auto-complete-stage";
import { isStageApprover } from "./is-stage-approver";
import { loadRunnableStage } from "./load-runnable-stage";
import { decideApprovalSchema } from "./stage-run-schemas";

// Approval stage: the named approver (a member, or anyone holding a named role) approves or rejects, with a note. The
// stage records who and when. An approval completes the stage. A rejection keeps the stage open (status Waiting) with the
// decision and note on it, and the approver can decide again later. When no approver is named, tasks:approve is needed.
// Only a person decides: an agent is refused, never turned into a proposal, so no agent can approve its own work.
export async function decideStageApproval(ctx: Ctx, input: unknown): Promise<{ stageId: string; decision: "APPROVED" | "REJECTED"; completed: boolean }> {
  const data = parseOrThrow(decideApprovalSchema, input);
  await requirePermission(ctx, "tasks", "update");
  assertStageRunPerson(ctx);
  const { stage, task } = await loadRunnableStage(ctx, data.stageId, "APPROVAL");
  const named = isStageApprover(ctx, stage.actionConfig);
  if (named === "NO") throw new PermissionError("You are not the approver of this stage.");
  if (named === "UNNAMED" && !(await hasPermission(ctx, "tasks", "approve"))) {
    throw new PermissionError("You do not have permission to approve this stage.");
  }
  const now = new Date();
  await getScopedDb(ctx).$transaction(async (tx) => {
    await tx.taskStage.update({
      where: { id: stage.id },
      data: {
        decision: data.decision,
        decidedById: ctx.userId,
        decidedByName: ctx.actorName ?? null,
        decidedAt: now,
        decisionNote: data.note ?? null,
        ...(data.decision === "REJECTED" ? { status: "WAITING" as const } : {}),
      },
    });
    await writeAudit(tx, ctx, {
      action: data.decision === "APPROVED" ? "TASK_STAGE_APPROVED" : "TASK_STAGE_REJECTED",
      resource: "tasks",
      resourceId: task.id,
      summary: (data.decision === "APPROVED" ? "Approved " : "Rejected ") + stage.name + " on " + task.title,
      before: { decision: stage.decision },
      after: { stageId: stage.id, decision: data.decision, note: data.note ?? null },
    });
  });
  const completed = data.decision === "APPROVED" && (await autoCompleteStage(ctx.workspaceId, stage.id, ctx.actorName ?? "Approver"));
  return { stageId: stage.id, decision: data.decision, completed };
}
