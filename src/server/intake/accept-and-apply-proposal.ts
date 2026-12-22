import type { Ctx } from "@/lib/ctx/types";
import { AppError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { ApplyProposalResult } from "./apply-proposal";
import { applyOutcome } from "./apply-outcome";
import { assertPersonDecision } from "./assert-person-decision";
import { claimAndAcceptFields } from "./claim-and-accept-fields";
import { runAppliers } from "./run-appliers";
import { acceptAndApplySchema } from "./schemas";
import { settleAfterApply } from "./settle-after-apply";
import { undoAcceptAndClaim } from "./undo-accept-and-claim";

// The one step behind "Apply accepted changes". It takes the ids of the changes the page showed, accepts the ones still
// undecided and applies the item, in three phases so no transaction is open while the appliers run:
//   1. a short transaction accepts the shown changes and claims the item (any refusal rolls it back);
//   2. the appliers run, each committing on its own (the proposal id is their idempotency key: the document-request applier
//      will not send twice for one proposal);
//   3. a second short transaction settles the item. If nothing at all was applied, a compensating transaction undoes phase 1.
// Appliers are never run again after one has committed: fields an automation filled in are left out of the run. Agent write changes are never accepted here (see isAgentWriteField).
export async function acceptAndApplyProposal(ctx: Ctx, input: unknown): Promise<ApplyProposalResult> {
  const { proposalId, fieldIds } = parseOrThrow(acceptAndApplySchema, input);
  await requirePermission(ctx, "intake", "approve");
  assertPersonDecision(ctx);
  const { proposal, accepted, automaticKeys, acceptedNowIds } = await claimAndAcceptFields(ctx, proposalId, fieldIds);
  const { appliedKeys, failures } = await runAppliers(ctx, proposal, accepted);
  // With only the automation's fields left to count, there was nothing more to write.
  const outcome = accepted.length === 0 && automaticKeys.length > 0 ? "APPLIED" : applyOutcome(accepted.length, appliedKeys.length);
  if (outcome === "NOTHING") {
    await undoAcceptAndClaim(ctx, proposalId, acceptedNowIds);
    throw new AppError(failures[0] ?? "Nothing was applied.", "APPLY_FAILED", 422);
  }
  const acceptedCount = accepted.length + automaticKeys.length;
  await settleAfterApply(ctx, proposal, { outcome, acceptedCount, appliedKeys: [...automaticKeys, ...appliedKeys], failures });
  return { outcome, applied: appliedKeys.length, failures };
}
