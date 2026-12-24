import { requireCtx } from "@/lib/auth/require-ctx";
import type { ScoreLinkFact } from "@/server/home/score-work-types";
import { loadScoreWorkStates } from "@/server/score/load-score-work-states";
import { HomeScoreTag } from "./HomeScoreTag";

// The Score tag of a row whose job is with Score: gone once Score says the job has ended. It shares the answer with the strip and the card.
export async function HomeJobScoreTag({ job }: { job: ScoreLinkFact }) {
  const states = await loadScoreWorkStates(await requireCtx(), [{ ...job, answered: false }]);
  return states.get(job.id) === "ended" ? null : <HomeScoreTag />;
}
