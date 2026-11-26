import { approveFinancialExtraction } from "@/server/vault/financial/approve-financial-extraction";
import { updateFinancialExtraction } from "@/server/vault/financial/update-financial-extraction";
import type { IntakeApplier } from "./intake-applier";
import { toVaultFinancialCall } from "./to-vault-financial-call";

// An agent's financial proposal on a vault document: approving it saves the corrected details, or approves the reading,
// as the approving person (not as the agent). The services check that person's vault permissions and write the audit.
export const vaultFinancialApplier: IntakeApplier = {
  id: "vault-financial",
  wholeResource: "vault",
  claimsField: () => false,
  async apply(ctx, proposal) {
    const call = toVaultFinancialCall(proposal.changes);
    if (call.op === "financialApprove") await approveFinancialExtraction(ctx, call.input);
    else await updateFinancialExtraction(ctx, call.input);
  },
};
