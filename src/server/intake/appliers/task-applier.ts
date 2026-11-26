import { createTask } from "@/server/tasks/create-task";
import type { IntakeApplier } from "./intake-applier";
import { toCreateTaskInput } from "./to-create-task-input";

// An agent's task proposal: approving it creates the task as the approving person (not as the agent).
export const taskApplier: IntakeApplier = {
  id: "task-create",
  wholeResource: "tasks",
  claimsField: () => false,
  async apply(ctx, proposal) {
    await createTask(ctx, toCreateTaskInput(proposal.changes));
  },
};
