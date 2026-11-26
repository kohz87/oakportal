import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requireTaskRow } from "./require-task-row";
import { tickChecklistSchema } from "./schemas";
import { assertTaskAcceptsStageChange } from "./assert-task-accepts-stage-change";
import { proposeTaskChange } from "./propose-task-change";

// Ticks or unticks one checklist item of a stage.
export async function tickChecklistItem(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(tickChecklistSchema, input);
  if (ctx.actor === "agent") {
    return proposeTaskChange(ctx, { op: "tickChecklist", ...data }, "Proposed a checklist change");
  }
  await requirePermission(ctx, "tasks", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const item = await tx.taskStageChecklistItem.findFirst({
      where: { id: data.checklistItemId },
      select: { id: true, taskStageId: true, label: true },
    });
    if (!item) throw new NotFoundError("Checklist item not found.");
    const stage = await tx.taskStage.findFirst({ where: { id: item.taskStageId }, select: { taskId: true, name: true } });
    if (!stage) throw new NotFoundError("Stage not found.");
    const task = await requireTaskRow(tx, stage.taskId);
    assertTaskAcceptsStageChange(task.status);
    const updated = await tx.taskStageChecklistItem.update({
      where: { id: item.id },
      data: { isCompleted: data.isCompleted, completedAt: data.isCompleted ? new Date() : null },
      select: { id: true, label: true, position: true, isCompleted: true, completedAt: true },
    });
    await writeAudit(tx, ctx, {
      action: "TASK_CHECKLIST_UPDATED",
      resource: "tasks",
      resourceId: task.id,
      summary: (data.isCompleted ? "Ticked " : "Unticked ") + item.label + " on " + stage.name,
      after: { checklistItemId: item.id, isCompleted: data.isCompleted },
    });
    return updated;
  });
}
