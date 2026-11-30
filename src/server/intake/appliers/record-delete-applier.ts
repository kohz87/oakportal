import type { IntakeApplier } from "./intake-applier";
import { applyRecordDelete } from "./apply-record-delete";
import { DELETE_REASON_KEY, DELETE_RECORD_KEY } from "./agency-field-keys";

// An agent's bin proposal. Accepting it moves the record to the recycle bin as the approving person (needs its <resource>:delete).
export const recordDeleteApplier: IntakeApplier = {
  id: "record-delete",
  claimsField: (fieldKey) => fieldKey === DELETE_RECORD_KEY || fieldKey === DELETE_REASON_KEY,
  async apply(ctx, proposal, fields) {
    await applyRecordDelete(ctx, proposal, fields);
  },
};
