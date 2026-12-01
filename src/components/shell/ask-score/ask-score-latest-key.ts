import type { AskScoreTurn } from "@/lib/score/ask-score-turn";

/** Changes when a question is added or the newest one gets its answer, and not on a plain reload; the window scrolls to the latest message when it changes. Empty with no questions. */
export function askScoreLatestKey(turns: readonly Pick<AskScoreTurn, "id" | "answer">[]): string {
  const last = turns[turns.length - 1];
  return last ? last.id + (last.answer ? ":answered" : ":open") : "";
}
