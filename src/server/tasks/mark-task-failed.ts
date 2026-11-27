import type { Ctx } from "@/lib/ctx/types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { changeTaskStatus } from "./change-task-status";
import { failTaskSchema } from "./schemas";

// Marks a task as failed with the reason. Retry clears the failure.
export async function markTaskFailed(ctx: Ctx, input: unknown) {
  const { taskId, reason } = parseOrThrow(failTaskSchema, input);
  return changeTaskStatus(ctx, taskId, "fail", reason);
}
