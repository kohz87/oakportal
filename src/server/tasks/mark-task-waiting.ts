import type { Ctx } from "@/lib/ctx/types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { changeTaskStatus } from "./change-task-status";
import { taskIdSchema } from "./schemas";

// Marks an open task as waiting on the client. Resume puts it back to work.
export async function markTaskWaiting(ctx: Ctx, input: unknown) {
  const { taskId } = parseOrThrow(taskIdSchema, input);
  return changeTaskStatus(ctx, taskId, "waitClient");
}
