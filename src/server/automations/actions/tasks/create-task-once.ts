import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { isUniqueViolation } from "@/server/admin-identity/is-unique-violation";
import { createTask } from "@/server/tasks/create-task";
import type { StepClaim } from "../../run/hold-step-claim";

// The one place an automation step creates a task. The task takes the step's own id, so a repeat (after a crash that came after the task was
// saved) meets a unique violation and reads the task back instead of making a second one.
export async function createTaskOnce(
  ctx: Ctx,
  input: { taskId: string; claim: StepClaim; automationRunId: string; data: Record<string, unknown> },
): Promise<string> {
  try {
    const made = await createTask(ctx, input.data, { id: input.taskId, claim: input.claim, automationRunId: input.automationRunId });
    // A system ctx always creates the task directly; the proposal branch is for agents only.
    if (!("id" in made)) throw new ConflictError("The task was not made. Retry the step.");
    return made.id;
  } catch (err) {
    if (!isUniqueViolation(err)) throw err;
    const existing = await getScopedDb(ctx).task.findFirst({ where: { id: input.taskId }, select: { id: true } });
    if (!existing) throw err;
    return existing.id;
  }
}
