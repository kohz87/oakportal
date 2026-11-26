import type { IntakeApplier } from "./intake-applier";
import { applyContactMerge } from "./apply-contact-merge";
import { MERGE_CONTACTS_KEY } from "./agent-write-field-keys";

// An agent's merge proposal: accepting it merges the sources into the master as the approving person (needs contacts:delete).
export const contactMergeApplier: IntakeApplier = {
  id: "contact-merge",
  claimsField: (fieldKey) => fieldKey === MERGE_CONTACTS_KEY,
  async apply(ctx, proposal, fields) {
    await applyContactMerge(ctx, proposal, fields);
  },
};
