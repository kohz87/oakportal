import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { deriveTaskStatus } from "./status";
import { ensureCompanyInWorkspace } from "./ensure-company-in-workspace";
import { normalizeStageOutcome } from "./stage-outcome-rules";
import { readTaskBranches } from "./read-task-branches";
import { resolveBranchPlan } from "./resolve-branch-plan";
import { requireTaskRow } from "./require-task-row";
import { completeStageSchema } from "./schemas";
import { assertTaskAcceptsStageChange } from "./assert-task-accepts-stage-change";
import { upsertStageOutcome } from "./upsert-stage-outcome";
import { proposeTaskChange } from "./propose-task-change";

// Completes a stage with its outcome, then follows any branch for that outcome. Stages a branch passes over
// that have not started are skipped. The task status is worked out again.
export async function completeTaskStage(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(completeStageSchema, input);
  await requirePermission(ctx, "tasks", "update");
  if (ctx.actor === "agent") {
    return proposeTaskChange(ctx, { op: "completeStage", ...data }, "Proposed completing a task stage");
  }
  return getScopedDb(ctx).$transaction(async (tx) => {
    const stage = await tx.taskStage.findFirst({
      where: { id: data.stageId },
      select: { id: true, taskId: true, name: true, position: true, actionType: true, status: true, actionConfig: true, startedAt: true, decision: true },
    });
    if (!stage) throw new NotFoundError("Stage not found.");
    // An Approval stage is closed only by its approver's approval (decideStageApproval), never by the one-click complete.
    if (stage.actionType === "APPROVAL" && stage.decision !== "APPROVED") {
      throw new ValidationError("This stage needs its approver to approve it.");
    }
    const task = await requireTaskRow(tx, stage.taskId);
    assertTaskAcceptsStageChange(task.status);
    if (stage.status === "COMPLETED" || stage.status === "SKIPPED") {
      throw new ConflictError("This stage is already closed.");
    }
    const outcome = normalizeStageOutcome(stage.actionType, data.outcome);
    if (outcome?.companyId) await ensureCompanyInWorkspace(tx, outcome.companyId);
    const siblings = await tx.taskStage.findMany({
      where: { taskId: task.id },
      orderBy: { position: "asc" },
      select: { id: true, position: true, status: true, completedAt: true },
    });
    const now = new Date();
    // A stage's time starts when the previous stage finished (or at task creation for the first stage).
    const previous = siblings
      .filter((row) => row.position < stage.position && row.completedAt !== null)
      .reduce<Date | null>((latest, row) => (row.completedAt && (!latest || row.completedAt > latest) ? row.completedAt : latest), null);
    const startedAt = stage.startedAt ?? previous ?? task.createdAt;
    if (outcome) await upsertStageOutcome(tx, ctx.workspaceId, stage.id, outcome);
    const plan = resolveBranchPlan({
      stages: siblings,
      completedPosition: stage.position,
      branches: readTaskBranches(stage.actionConfig),
      outcomeType: outcome?.type ?? null,
    });
    await tx.taskStage.update({
      where: { id: stage.id },
      data: {
        status: "COMPLETED",
        startedAt,
        completedAt: now,
        skipReason: null,
        ...(data.notes !== undefined ? { notes: data.notes } : {}),
      },
    });
    if (plan.skipIds.length > 0) {
      await tx.taskStage.updateMany({
        where: { id: { in: plan.skipIds } },
        data: { status: "SKIPPED", skipReason: "Skipped by branch after " + stage.name },
      });
    }
    // The stage that follows starts now (never one a branch skipped or that is already closed).
    const next = plan.nextPosition === null ? undefined : siblings.find((row) => row.position === plan.nextPosition);
    if (next && next.status === "NOT_STARTED" && !plan.skipIds.includes(next.id)) {
      await tx.taskStage.update({ where: { id: next.id }, data: { status: "IN_PROGRESS", startedAt: now } });
    }
    const allStages = await tx.taskStage.findMany({ where: { taskId: task.id }, select: { status: true } });
    const taskStatus = deriveTaskStatus(allStages, task.status);
    if (taskStatus !== task.status) await tx.task.update({ where: { id: task.id }, data: { status: taskStatus } });
    await writeAudit(tx, ctx, {
      action: "TASK_STAGE_COMPLETED",
      resource: "tasks",
      resourceId: task.id,
      summary: "Completed stage " + stage.name + " on " + task.title,
      after: { stageId: stage.id, outcomeType: outcome?.type ?? null, skipped: plan.skipIds.length, taskStatus },
    });
    return { stageId: stage.id, status: "COMPLETED", taskStatus, skippedStageIds: plan.skipIds, nextPosition: plan.nextPosition };
  });
}
