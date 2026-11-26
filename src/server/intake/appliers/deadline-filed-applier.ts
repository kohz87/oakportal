import type { IntakeApplier } from "./intake-applier";
import { applyDeadlineFiled } from "./apply-deadline-filed";
import { DEADLINE_PROOF_KEY, DEADLINE_STATUS_KEY } from "./agent-write-field-keys";

// An agent's mark-deadline-filed proposal: accepting the completion and its proof closes the deadline as the approving person.
export const deadlineFiledApplier: IntakeApplier = {
  id: "deadline-filed",
  claimsField: (fieldKey) => fieldKey === DEADLINE_STATUS_KEY || fieldKey === DEADLINE_PROOF_KEY,
  async apply(ctx, proposal, fields) {
    await applyDeadlineFiled(ctx, proposal, fields);
  },
};
