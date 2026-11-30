import type { IntakeApplier } from "./intake-applier";
import { applyBillingChange } from "./apply-billing-change";

// An agent's billing proposal (quantity, defer, reopen or waive): accepting its fields applies it as the approving person.
export const billingChangeApplier: IntakeApplier = {
  id: "billing-change",
  claimsField: (fieldKey) => fieldKey.startsWith("billing."),
  async apply(ctx, proposal, fields) {
    await applyBillingChange(ctx, proposal, fields);
  },
};
