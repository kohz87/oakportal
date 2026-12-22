import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { AppError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { applyOutcome, type ApplyOutcome } from "./apply-outcome";
import { assertNotBeingFilledIn } from "./assert-not-being-filled-in";
import { assertPersonDecision } from "./assert-person-decision";
import { readAutoApplyMarks } from "./read-auto-apply-marks";
import { claimPendingProposal } from "./claim-pending-proposal";
import { assertCanEndCompany } from "./assert-can-end-company";
import { assertCanResumeCompany } from "./assert-can-resume-company";
import { refuseApply } from "./refuse-apply";
import { releaseProposalClaim } from "./release-proposal-claim";
import { loadPendingProposal } from "./load-pending-proposal";
import { runAppliers } from "./run-appliers";
import { settleProposal } from "./settle-proposal";
import { settleStaleAutoClaim } from "./settle-stale-auto-claim";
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
  await settleStaleAutoClaim(ctx, proposalId);
  const loaded = await loadPendingProposal(ctx, proposalId);
  // Claim first, then read the fields: a decision made while this ran is either already saved or refused as decided.
  await claimPendingProposal(ctx, proposalId);
  // The automation's marks are read after the claim on the item, so one made a moment ago is seen.
  const { changes } = (await getScopedDb(ctx).proposal.findFirst({ where: { id: proposalId }, select: { changes: true } })) ?? loaded;
  try {
    await getScopedDb(ctx).$transaction((tx) => assertNotBeingFilledIn(tx, changes));
  } catch (err) {
    await releaseProposalClaim(ctx, proposalId);
    throw err;
  }
  const fields = await getScopedDb(ctx).proposalField.findMany({ where: { proposalId }, orderBy: { id: "asc" } });
  const proposal = { ...loaded, changes, fields };
  const refusal = refuseApply(proposal);
  if (refusal) {
    await releaseProposalClaim(ctx, proposalId);
    if (refusal !== "REJECT_ALL") throw refusal;
    await rejectProposal(ctx, { proposalId });
    return { outcome: "REJECTED", applied: 0, failures: [] };
  }
  // Fields an automation filled in are never written again, and count as applied.
  const written = new Set(readAutoApplyMarks(changes).written);
  const automaticKeys = proposal.fields.filter((field) => written.has(field.id)).map((field) => field.fieldKey);
  const accepted = proposal.fields.filter((field) => field.decision === "ACCEPTED" && !written.has(field.id));
  try {
    await assertCanEndCompany(ctx, proposal.companyId, accepted);
    await assertCanResumeCompany(ctx, proposal.companyId, accepted);
  } catch (err) {
    await releaseProposalClaim(ctx, proposalId);
    throw err;
  }
  const { appliedKeys, failures } = await runAppliers(ctx, proposal, accepted);

  const outcome = accepted.length === 0 && automaticKeys.length > 0 ? "APPLIED" : applyOutcome(accepted.length, appliedKeys.length);
  if (outcome === "NOTHING") {
    await releaseProposalClaim(ctx, proposalId);
    throw new AppError(failures[0] ?? "Nothing was applied.", "APPLY_FAILED", 422);
  }

  await getScopedDb(ctx).$transaction((tx) => settleProposal(tx, ctx, proposal, { outcome, acceptedCount: accepted.length + automaticKeys.length, appliedKeys: [...automaticKeys, ...appliedKeys], failures }));
  return { outcome, applied: appliedKeys.length, failures };
}
