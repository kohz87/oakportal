// Adds a blocker for each document a task stage outcome points at, unless it already has one. A deleted task does not count.
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { DeleteBlocker } from "./load-delete-blockers";

export async function addTaskBlockers(ctx: Ctx, db: ScopedTx, documentIds: string[], blockers: Map<string, DeleteBlocker>): Promise<void> {
  const outcomes = await db.taskStageOutcome.findMany({
    where: { generatedDocumentId: { in: documentIds } },
    select: { generatedDocumentId: true, taskStageId: true },
  });
  if (outcomes.length === 0) return;
  const stages = await db.taskStage.findMany({ where: { id: { in: outcomes.map((row) => row.taskStageId) } }, select: { id: true, taskId: true } });
  const tasks = await db.task.findMany({
    where: { id: { in: stages.map((stage) => stage.taskId) }, deletedAt: null },
    select: { id: true, title: true },
  });
  const canSeeTasks = await hasPermission(ctx, "tasks", "read");
  const taskById = new Map(tasks.map((task) => [task.id, task]));
  const taskIdByStage = new Map(stages.map((stage) => [stage.id, stage.taskId]));
  for (const outcome of outcomes) {
    const task = taskById.get(taskIdByStage.get(outcome.taskStageId) ?? "");
    if (!task || !outcome.generatedDocumentId || blockers.has(outcome.generatedDocumentId)) continue;
    blockers.set(outcome.generatedDocumentId, {
      reason: canSeeTasks
        ? 'It is the result of a stage in the task "' + task.title + '". Change that stage\'s result first.'
        : "It is the result of a task stage, so it cannot be deleted.",
      link: canSeeTasks ? { href: "/tasks/" + encodeURIComponent(task.id), label: "Open the task" } : null,
    });
  }
}
