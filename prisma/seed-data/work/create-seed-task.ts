import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { createTask } from "../../../src/server/tasks/create-task";
import { updateTask } from "../../../src/server/tasks/update-task";
import { findSeedTaskDeadline } from "./find-seed-task-deadline";
import type { TaskSeed } from "./task-seed-data";

export type SeedTaskTarget = { seed: TaskSeed; companyId: string; ownerId: string | null; pipelineVersionId: string };

// Creates a task from a published pipeline version through createTask, or returns the one already seeded
// (same company and title), linking it to a deadline when the seed names one. Returns the task id.
export async function createSeedTask(db: PrismaClient, ctx: Ctx, target: SeedTaskTarget): Promise<string> {
  const scope = { workspaceId: ctx.workspaceId, companyId: target.companyId, title: target.seed.title, deletedAt: null };
  const deadlineId = target.seed.deadlineMilestone
    ? await findSeedTaskDeadline(db, ctx.workspaceId, target.companyId, target.seed.deadlineMilestone)
    : null;
  const existing = await db.task.findFirst({ where: scope, select: { id: true, deadlineOccurrenceId: true } });
  if (existing) {
    if (deadlineId && existing.deadlineOccurrenceId !== deadlineId) await updateTask(ctx, { taskId: existing.id, deadlineOccurrenceId: deadlineId });
    return existing.id;
  }
  await createTask(ctx, {
    title: target.seed.title,
    description: target.seed.note,
    companyId: target.companyId,
    ownerId: target.ownerId,
    dueDate: target.seed.due,
    priority: target.seed.priority,
    pipelineVersionId: target.pipelineVersionId,
    deadlineOccurrenceId: deadlineId,
  });
  const created = await db.task.findFirstOrThrow({ where: scope, select: { id: true } });
  return created.id;
}
