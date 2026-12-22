import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { holdStepClaim, type StepClaim } from "@/server/automations/run/hold-step-claim";
import { jsonObject } from "@/server/pipelines/json-object";
import { buildTaskStageSeeds } from "./build-task-stage-seeds";
import { buildTaskTitle } from "./build-task-title";
import { ensureAdHocVersion } from "./ensure-ad-hoc-version";
import { ensureCompanyInWorkspace } from "./ensure-company-in-workspace";
import { ensureDeadlineForTask } from "./ensure-deadline-for-task";
import { ensureTaskOwnerMember } from "./ensure-task-owner-member";
import { createTaskSchema } from "./schemas";
import { proposeTaskChange } from "./propose-task-change";

// Creates a task. From a published pipeline version it also creates the stages and checklist rows.
// An automation step passes its own task id (so a repeat makes nothing), its claim (so a step no longer held writes nothing) and its run.
export async function createTask(ctx: Ctx, input: unknown, options: { id?: string; claim?: StepClaim; automationRunId?: string } = {}) {
  const data = parseOrThrow(createTaskSchema, input);
  await requirePermission(ctx, "tasks", "create");
  await ensureTaskOwnerMember(ctx, data.ownerId);
  const title = data.title || (await buildTaskTitle(ctx, data));
  if (ctx.actor === "agent") {
    return proposeTaskChange(ctx, { op: "createTask", ...data, title }, "Proposed task " + title);
  }
  return getScopedDb(ctx).$transaction(async (tx) => {
    if (options.claim) await holdStepClaim(tx, options.claim);
    const versionId = data.pipelineVersionId ?? (await ensureAdHocVersion(ctx, tx));
    const version = await tx.taskPipelineVersion.findFirst({ where: { id: versionId }, select: { id: true, publishedAt: true } });
    if (!version) throw new NotFoundError("Pipeline version not found.");
    if (version.publishedAt === null) throw new ValidationError("Only published pipeline versions can start tasks.");
    if (data.companyId) await ensureCompanyInWorkspace(tx, data.companyId);
    if (data.deadlineOccurrenceId) await ensureDeadlineForTask(tx, data.deadlineOccurrenceId, data.companyId ?? null);
    const stages = await tx.taskPipelineStage.findMany({
      where: { versionId },
      orderBy: { position: "asc" },
      select: { id: true, name: true, description: true, position: true, actionType: true, icon: true, isRequired: true, actionConfig: true },
    });
    const task = await tx.task.create({
      data: {
        ...(options.id ? { id: options.id } : {}),
        workspaceId: ctx.workspaceId,
        pipelineVersionId: versionId,
        companyId: data.companyId ?? null,
        ownerId: data.ownerId ?? null,
        deadlineOccurrenceId: data.deadlineOccurrenceId ?? null,
        title,
        description: data.description ?? null,
        priority: data.priority ?? "MEDIUM",
        dueDate: data.dueDate ?? null,
        snapshotLockedAt: new Date(),
      },
      select: { id: true, title: true },
    });
    for (const seed of buildTaskStageSeeds(stages)) {
      const row = await tx.taskStage.create({
        data: {
          workspaceId: ctx.workspaceId,
          taskId: task.id,
          name: seed.name,
          description: seed.description,
          position: seed.position,
          actionType: seed.actionType,
          icon: seed.icon,
          isRequired: seed.isRequired,
          actionConfig: jsonObject(seed.actionConfig) as Prisma.InputJsonObject,
        },
        select: { id: true },
      });
      if (seed.checklist.length > 0) {
        await tx.taskStageChecklistItem.createMany({
          data: seed.checklist.map((label, position) => ({ workspaceId: ctx.workspaceId, taskStageId: row.id, label, position })),
        });
      }
    }
    await writeAudit(tx, ctx, {
      action: "TASK_CREATED",
      resource: "tasks",
      resourceId: task.id,
      summary: "Created task " + task.title,
      after: { pipelineVersionId: versionId, stageCount: stages.length, companyId: data.companyId ?? null, deadlineOccurrenceId: data.deadlineOccurrenceId ?? null, ...(options.automationRunId ? { automationRunId: options.automationRunId } : {}) },
    });
    return { id: task.id, title: task.title, stageCount: stages.length };
  });
}
