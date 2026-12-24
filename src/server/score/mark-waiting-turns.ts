import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { AskScoreTurn } from "@/lib/score/ask-score-turn";
import { loadScoreWorkStates } from "./load-score-work-states";

// Marks the open questions that wait for a person in Score (an approval, say), so the window does not say "Thinking" while nothing
// moves until somebody answers there. Only questions Score took and has not answered are asked about; without any, nothing is read.
export async function markWaitingTurns(ctx: Ctx, turns: AskScoreTurn[]): Promise<AskScoreTurn[]> {
  const open = turns.filter((turn) => !turn.answer && !turn.delivery).map((turn) => turn.id);
  if (open.length === 0) return turns;
  const jobs = await getScopedDb(ctx).scoreJobLink.findMany({
    where: { id: { in: open } },
    select: { id: true, kind: true, jobId: true, queueId: true },
  });
  const states = await loadScoreWorkStates(ctx, jobs.map((job) => ({ ...job, answered: false })));
  return turns.map((turn) => (states.get(turn.id) === "waiting" ? { ...turn, waiting: true } : turn));
}
