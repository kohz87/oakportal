import type { HomeItem } from "./home-item";
import { relatesToProposal } from "./relates-to-proposal";
import { scoreTargetOf } from "./score-target-of-item";
import type { ScoreLinkFact, ScoreProposalFact, ScoreWork } from "./score-work-types";

// Matches one Home row to the open Score job and the pending agent draft for its record. Proposals are oldest first.
// A job is answered once any agent proposal for the record was created after it, whatever became of that proposal.
export function matchScoreWork(
  item: HomeItem,
  links: readonly ScoreLinkFact[],
  proposals: readonly ScoreProposalFact[],
): ScoreWork {
  const target = scoreTargetOf(item);
  const related = proposals.filter((proposal) => relatesToProposal(item, target, proposal));
  const draft = related.find((proposal) => proposal.status === "PENDING") ?? null;
  const latest = target
    ? links
        .filter((l) => l.kind === target.kind && l.resource === target.resource && l.resourceId === target.resourceId)
        .reduce<ScoreLinkFact | null>((best, l) => (best === null || l.createdAt > best.createdAt ? l : best), null)
    : null;
  const openJob = latest !== null && !related.some((proposal) => proposal.createdAt >= latest.createdAt);
  return { openJob, draft };
}
