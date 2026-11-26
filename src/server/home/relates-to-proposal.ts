import type { HomeItem } from "./home-item";
import type { ScoreTarget } from "./score-target-of-item";
import type { ScoreLinkFact, ScoreProposalFact } from "./score-work-types";
import { changesCarryId } from "./changes-carry-id";

// Whether an agent proposal belongs to a Home row. A row that is itself a proposal matches only that proposal.
// Any other row matches a proposal only if (a) the proposal is about the same record (its resourceId, or an id in its
// changes, is the row's record), or (b) an agent made it after the row's latest Score hand-over, for the same company.
// A proposal for the same company that is neither is someone else's work and never shows as this row's draft.
export function relatesToProposal(
  item: HomeItem,
  target: ScoreTarget | null,
  latestLink: ScoreLinkFact | null,
  proposal: ScoreProposalFact,
): boolean {
  if (item.source === "pending-approval") return target !== null && proposal.id === target.resourceId;
  if (target === null) return false;
  const recordId = target.resourceId;
  if (recordId !== null && target.kind !== "HAND_COMPANY") {
    if (proposal.resourceId === recordId || changesCarryId(proposal.changes, recordId)) return true;
  }
  return (
    latestLink !== null &&
    item.companyId !== null &&
    proposal.companyId === item.companyId &&
    proposal.createdAt >= latestLink.createdAt
  );
}
