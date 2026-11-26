import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { resolveResourceApplier } from "./appliers/resolve-resource-applier";
import { refuseUnsupportedResource } from "./appliers/refuse-unsupported-resource";
import { assertPersonDecision } from "./assert-person-decision";
import { claimPendingProposal } from "./claim-pending-proposal";
import { loadPendingProposal } from "./load-pending-proposal";
import { releaseProposalClaim } from "./release-proposal-claim";
import { proposalIdSchema } from "./schemas";

// Approves an agent proposal that has no field rows. Only resources with an applier can be approved; the others are rejected.
export async function approveAgentProposal(ctx: Ctx, input: unknown): Promise<{ approved: true }> {
  const { proposalId } = parseOrThrow(proposalIdSchema, input);
  await requirePermission(ctx, "intake", "approve");
  assertPersonDecision(ctx);
  const proposal = await loadPendingProposal(ctx, proposalId);
  if (proposal.fields.length > 0) throw new ValidationError("Accept or reject each change instead.");
  const applier = resolveResourceApplier(proposal.resource);
  if (!applier) refuseUnsupportedResource(proposal.resource);
  await claimPendingProposal(ctx, proposalId);
  try {
    await applier.apply(ctx, proposal, []);
  } catch (err) {
    await releaseProposalClaim(ctx, proposalId);
    throw err;
  }
  await getScopedDb(ctx).$transaction((tx) =>
    writeAudit(tx, ctx, {
      action: "PROPOSAL_APPROVED",
      resource: proposal.resource,
      resourceId: proposalId,
      summary:
        "Drafted by " + proposal.sourceName + ", approved by " + (ctx.actorName ?? "a person") + "; the change was applied",
      proposalId,
    }),
  );
  return { approved: true };
}
