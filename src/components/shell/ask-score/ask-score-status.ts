import type { AskScoreTurn } from "@/lib/score/ask-score-turn";
import { ASK_SCORE_TIMING } from "./ask-score-timing";

export type AskScoreStatus = { kind: "thinking" | "queued"; text: string; animated: true } | { kind: "stale"; text: string; animated: false };

type StatusTurn = Pick<AskScoreTurn, "answer" | "status" | "createdAt">;

// The status line under the unanswered question turns[index] (turns are oldest first), at server time "now". Past the stale
// age there are no dots: a moving indicator on a question that may never be answered would be a lie. "Queued" shows only
// while an older question of the same person is still open and recent, because Score takes them one at a time; the link's
// own status is set once at send and never updated, so on its own it would say "queued" for as long as the question is open.
// When the window has stopped reloading (watchOver: watch ended or failures) an open question is "Still open in Score" whatever
// its age, because nothing will update the row any more: "Thinking" with moving dots would be a lie.
// (A send that failed leaves no row, so its error text stays on the question form.)
export function askScoreStatus(turns: readonly StatusTurn[], index: number, now: Date, watchOver: boolean): AskScoreStatus {
  const recent = (turn: StatusTurn) => now.getTime() - new Date(turn.createdAt).getTime() < ASK_SCORE_TIMING.staleMs;
  const turn = turns[index];
  if (watchOver || !recent(turn)) return { kind: "stale", text: "Still open in Score", animated: false };
  const olderOpen = turns.slice(0, index).some((other) => !other.answer && recent(other));
  return turn.status === "QUEUED" && olderOpen
    ? { kind: "queued", text: "Queued behind an earlier question in Score", animated: true }
    : { kind: "thinking", text: "Thinking", animated: true };
}
