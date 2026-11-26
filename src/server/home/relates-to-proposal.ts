import type { HomeItem } from "./home-item";
import type { ScoreTarget } from "./score-target-of-item";
import type { ScoreProposalFact } from "./score-work-types";

// Whether an agent proposal is about the record a Home row shows: the row's own record id, or its company. A row that
// is itself a proposal matches only that proposal.
export function relatesToProposal(item: HomeItem, target: ScoreTarget | null, proposal: ScoreProposalFact): boolean {
  if (item.source === "pending-approval") return target !== null && proposal.id === target.resourceId;
  if (target?.resourceId && proposal.resourceId === target.resourceId) return true;
  return item.companyId !== null && proposal.companyId === item.companyId;
}
