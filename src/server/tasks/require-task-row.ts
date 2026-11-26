import { NotFoundError } from "@/lib/errors";
import type { ScopedTx } from "@/server/pipelines/scoped-tx";
import { TASK_ROW_SELECT } from "./task-row-select";

// Loads a live task row inside a transaction. Throws NotFoundError when it is missing or deleted.
export async function requireTaskRow(tx: ScopedTx, taskId: string) {
  const task = await tx.task.findFirst({ where: { id: taskId, deletedAt: null }, select: TASK_ROW_SELECT });
  if (!task) throw new NotFoundError("Task not found.");
  return task;
}
