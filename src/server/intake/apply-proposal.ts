import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { AppError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { applyOutcome, type ApplyOutcome } from "./apply-outcome";
import { assertPersonDecision } from "./assert-person-decision";
import { claimPendingProposal } from "./claim-pending-proposal";
import { assertCanEndCompany } from "./assert-can-end-company";
import { assertCanResumeCompany } from "./assert-can-resume-company";
import { refuseApply } from "./refuse-apply";
import { releaseProposalClaim } from "./release-proposal-claim";
import { loadPendingProposal } from "./load-pending-proposal";
import { runAppliers } from "./run-appliers";
import { settleProposal } from "./settle-proposal";
import { proposalIdSchema } from "./schemas";
import { rejectProposal } from "./reject-proposal";

export interface ApplyProposalResult {
  outcome: ApplyOutcome | "REJECTED";
  applied: number;
  failures: string[];
}

// Applies the ACCEPTED fields of an intake item through their appliers. Every field must be decided first and the item linked.
// PENDING fields are never treated as accepted. If nothing could be applied the claim is released.
export async function applyProposal(ctx: Ctx, input: unknown): Promise<ApplyProposalResult> {
  const { proposalId } = parseOrThrow(proposalIdSchema, input);
  await requirePermission(ctx, "intake", "approve");
  assertPersonDecision(ctx);
  const loaded = await loadPendingProposal(ctx, proposalId);
  // Claim first, then read the fields: a decision made while this ran is either already saved or refused as decided.
  await claimPendingProposal(ctx, proposalId);
  const fields = await getScopedDb(ctx).proposalField.findMany({ where: { proposalId }, orderBy: { id: "asc" } });
  const proposal = { ...loaded, fields };
  const refusal = refuseApply(proposal);
  if (refusal) {
    await releaseProposalClaim(ctx, proposalId);
    if (refusal !== "REJECT_ALL") throw refusal;
    await rejectProposal(ctx, { proposalId });
    return { outcome: "REJECTED", applied: 0, failures: [] };
  }
  const accepted = proposal.fields.filter((field) => field.decision === "ACCEPTED");
  try {
    await assertCanEndCompany(ctx, proposal.companyId, accepted);
    await assertCanResumeCompany(ctx, proposal.companyId, accepted);
  } catch (err) {
    await releaseProposalClaim(ctx, proposalId);
    throw err;
  }
  const { appliedKeys, failures } = await runAppliers(ctx, proposal, accepted);

  const outcome = applyOutcome(accepted.length, appliedKeys.length);
  if (outcome === "NOTHING") {
    await releaseProposalClaim(ctx, proposalId);
    throw new AppError(failures[0] ?? "Nothing was applied.", "APPLY_FAILED", 422);
  }

  await getScopedDb(ctx).$transaction((tx) => settleProposal(tx, ctx, proposal, { outcome, acceptedCount: accepted.length, appliedKeys, failures }));
  return { outcome, applied: appliedKeys.length, failures };
}
