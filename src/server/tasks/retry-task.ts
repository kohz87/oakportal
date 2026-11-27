import type { Ctx } from "@/lib/ctx/types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { changeTaskStatus } from "./change-task-status";
import { taskIdSchema } from "./schemas";

// Retries a failed task: the failure is cleared and the task goes back to In progress.
export async function retryTask(ctx: Ctx, input: unknown) {
  const { taskId } = parseOrThrow(taskIdSchema, input);
  return changeTaskStatus(ctx, taskId, "retry");
}
