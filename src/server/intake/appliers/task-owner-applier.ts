import type { IntakeApplier } from "./intake-applier";
import { applyTaskOwner } from "./apply-task-owner";
import { TASK_OWNER_KEY } from "./agent-write-field-keys";

// An agent's assign-task proposal: accepting the owner applies it as the approving person.
export const taskOwnerApplier: IntakeApplier = {
  id: "task-owner",
  claimsField: (fieldKey) => fieldKey === TASK_OWNER_KEY,
  async apply(ctx, proposal, fields) {
    await applyTaskOwner(ctx, proposal, fields);
  },
};
