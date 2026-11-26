import type { Ctx } from "@/lib/ctx/types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { changeTaskStatus } from "./change-task-status";
import { taskIdSchema } from "./schemas";

// Pauses a task that has not finished. Its stages stop moving until it is resumed.
export async function pauseTask(ctx: Ctx, input: unknown) {
  const { taskId } = parseOrThrow(taskIdSchema, input);
  return changeTaskStatus(ctx, taskId, "pause");
}
