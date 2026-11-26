import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { resolveResourceApplier } from "@/server/intake/appliers/resolve-resource-applier";
import { summarizeChanges, type ChangeLine } from "@/server/intake/summarize-changes";
import type { ScoreProposalFact } from "./score-work-types";

export interface StartHereDraft {
  proposalId: string;
  title: string;
  sourceName: string;
  lines: ChangeLine[];
  // Approve and send shows only when the person may approve and the proposal can be applied as a whole.
  canApprove: boolean;
}

const SUMMARY_LINES = 3;

// The draft the Start here card shows: its title, a short summary, and whether this person can approve it as a whole.
export async function describeDraft(ctx: Ctx, proposal: ScoreProposalFact): Promise<StartHereDraft> {
  const fieldCount = await getScopedDb(ctx).proposalField.count({ where: { proposalId: proposal.id } });
  const mayApprove = await hasPermission(ctx, "intake", "approve");
  return {
    proposalId: proposal.id,
    title: proposal.title ?? "A draft from " + proposal.sourceName,
    sourceName: proposal.sourceName,
    lines: summarizeChanges(proposal.changes).slice(0, SUMMARY_LINES),
    canApprove: mayApprove && fieldCount === 0 && resolveResourceApplier(proposal.resource) !== null,
  };
}
