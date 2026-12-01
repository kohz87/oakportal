import type { Ctx } from "@/lib/ctx/types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { changeTaskStatus } from "./change-task-status";
import { cancelTaskSchema } from "./schemas";

// Cancels a task that is not already completed or cancelled. The reason is required and is kept in the audit history.
export async function cancelTask(ctx: Ctx, input: unknown) {
  const { taskId, reason } = parseOrThrow(cancelTaskSchema, input);
  return changeTaskStatus(ctx, taskId, "cancel", reason);
}
