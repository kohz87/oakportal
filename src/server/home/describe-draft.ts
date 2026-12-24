import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { resolveResourceApplier } from "@/server/intake/appliers/resolve-resource-applier";
import { loadProposalView } from "@/server/intake/agent-proposal/load-proposal-view";
import type { ChangeLine } from "@/server/intake/summarize-changes";
import type { ScoreProposalFact } from "./score-work-types";

export interface StartHereDraft {
  proposalId: string;
  title: string;
  sourceName: string;
  lines: ChangeLine[];
  // How many more rows the intake inbox shows.
  more: number;
  // Approve and send shows only when the person may approve and the proposal can be applied as a whole.
  canApprove: boolean;
}

const SUMMARY_LINES = 3;

// The draft the Start here card shows: its title, a short summary (all of it when it can be approved here), and whether this person can approve it as a whole.
export async function describeDraft(ctx: Ctx, proposal: ScoreProposalFact): Promise<StartHereDraft> {
  const fields = await getScopedDb(ctx).proposalField.findMany({ where: { proposalId: proposal.id }, select: { currentValue: true, incomingValue: true } });
  const view = await loadProposalView(ctx, proposal, fields);
  const canApprove = (await hasPermission(ctx, "intake", "approve")) && fields.length === 0 && resolveResourceApplier(proposal.resource) !== null;
  // Nobody approves here what the card does not show: with the button come all the rows.
  const shown = canApprove ? view.lines : view.lines.slice(0, SUMMARY_LINES);
  return {
    proposalId: proposal.id,
    title: view.heading,
    sourceName: proposal.sourceName,
    lines: shown.map((line) => ({ label: line.label, value: line.parts.map((part) => part.text).join(", ") })),
    more: fields.length + view.lines.length - shown.length,
    canApprove,
  };
}
