import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { changeTaskStatus } from "./change-task-status";
import { taskIdSchema } from "./schemas";

// Reopens a cancelled task: it goes back to the status its stages show (Not started or In progress; never straight to Completed).
// A person only: an agent cannot undo a cancellation, so it is refused rather than proposed.
export async function reopenTask(ctx: Ctx, input: unknown) {
  if (ctx.actor === "agent") throw new PermissionError("Only a signed-in person can reopen a task.");
  const { taskId } = parseOrThrow(taskIdSchema, input);
  return changeTaskStatus(ctx, taskId, "reopen");
}
