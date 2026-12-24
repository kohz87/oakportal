import { requireCtx } from "@/lib/auth/require-ctx";
import { isPastJobHours } from "@/server/home/is-past-job-hours";
import type { HomeItem } from "@/server/home/home-item";
import type { StartHereScore } from "@/server/home/load-start-here-score";
import type { ScoreLinkFact } from "@/server/home/score-work-types";
import { loadScoreWorkStates } from "@/server/score/load-score-work-states";
import { ScoreOfferBox } from "./ScoreOfferBox";
import { ScorePlainBox } from "./ScorePlainBox";
import { ScoreWorkingBox } from "./ScoreWorkingBox";

export interface ScoreWorkingBoxJobProps {
  item: HomeItem;
  score: StartHereScore;
  job: ScoreLinkFact;
}

// Asks Score how the item's job stands. Once it has ended the card is as it would be without it: Score's offer or the plain steps.
// So is a job of more than 24 hours ago of which Score says nothing, or a silent Score would keep the offer away for ever.
export async function ScoreWorkingBoxJob({ item, score, job }: ScoreWorkingBoxJobProps) {
  const states = await loadScoreWorkStates(await requireCtx(), [{ ...job, answered: false }]);
  const state = states.get(job.id) ?? null;
  const over = state === "ended" || (state === null && isPastJobHours(job.createdAt, new Date()));
  if (!over) return <ScoreWorkingBox target={score.target} itemKey={score.itemKey} state={state} sentAt={job.createdAt} />;
  return score.afterJob === "offer" && score.target ? <ScoreOfferBox target={score.target} itemKey={score.itemKey} /> : <ScorePlainBox item={item} />;
}
