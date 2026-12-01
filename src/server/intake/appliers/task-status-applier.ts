import type { IntakeApplier } from "./intake-applier";
import { applyTaskStatus } from "./apply-task-status";
import { TASK_CANCEL_REASON_KEY, TASK_FAILURE_REASON_KEY, TASK_STATUS_KEY } from "./agent-write-field-keys";

// An agent's task-status proposal: accepting its status change applies it as the approving person.
export const taskStatusApplier: IntakeApplier = {
  id: "task-status",
  claimsField: (fieldKey) => fieldKey === TASK_STATUS_KEY || fieldKey === TASK_FAILURE_REASON_KEY || fieldKey === TASK_CANCEL_REASON_KEY,
  async apply(ctx, proposal, fields) {
    await applyTaskStatus(ctx, proposal, fields);
  },
};
