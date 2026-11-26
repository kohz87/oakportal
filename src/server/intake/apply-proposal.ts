import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { AppError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { applyErrorMessage } from "./apply-error-message";
import { applyOutcome, type ApplyOutcome } from "./apply-outcome";
import { assertPersonDecision } from "./assert-person-decision";
import { claimPendingProposal } from "./claim-pending-proposal";
import { groupFieldsByApplier } from "./appliers/group-fields-by-applier";
import { unsupportedResourceMessage } from "./appliers/unsupported-resource-message";
import { refuseApply } from "./refuse-apply";
import { releaseProposalClaim } from "./release-proposal-claim";
import { loadPendingProposal } from "./load-pending-proposal";
import { mergeApplyResult } from "./merge-apply-result";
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
  const { groups, unclaimed } = groupFieldsByApplier(accepted);
  const failures: string[] = [];
  const appliedKeys: string[] = [];
  if (unclaimed.length > 0) failures.push(unsupportedResourceMessage(proposal.resource));
  for (const group of groups) {
    try {
      await group.applier.apply(ctx, proposal, group.fields);
      appliedKeys.push(...group.fields.map((field) => field.fieldKey));
    } catch (err) {
      failures.push(applyErrorMessage(err));
    }
  }

  const outcome = applyOutcome(accepted.length, appliedKeys.length);
  if (outcome === "NOTHING") {
    await releaseProposalClaim(ctx, proposalId);
    throw new AppError(failures[0] ?? "Nothing was applied.", "APPLY_FAILED", 422);
  }

  const note = "Applied " + appliedKeys.length + " of " + accepted.length + " accepted change(s)." + (failures.length ? " " + failures.join(" ") : "");
  await getScopedDb(ctx).$transaction(async (tx) => {
    await tx.proposal.update({
      where: { id: proposalId },
      data: { status: outcome, note, changes: mergeApplyResult(proposal.changes, { outcome, appliedFieldKeys: appliedKeys, failures }) },
    });
    await writeAudit(tx, ctx, {
      action: "INTAKE_APPLIED",
      resource: "intake",
      resourceId: proposalId,
      summary:
        "Drafted by " + proposal.sourceName + ", applied by " + (ctx.actorName ?? "a person") + ": " + appliedKeys.length + " of " + accepted.length + " change(s)",
      after: { outcome, appliedFieldKeys: appliedKeys },
      proposalId,
    });
  });
  return { outcome, applied: appliedKeys.length, failures };
}
