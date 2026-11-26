import type { Ctx } from "@/lib/ctx/types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { changeTaskStatus } from "./change-task-status";
import { taskIdSchema } from "./schemas";

// Completes a task whose required stages are all done or skipped.
export async function completeTask(ctx: Ctx, input: unknown) {
  const { taskId } = parseOrThrow(taskIdSchema, input);
  return changeTaskStatus(ctx, taskId, "complete");
}
