import type { AskScoreTurn } from "@/lib/score/ask-score-turn";
import { askScoreSendFailed } from "@/lib/score/ask-score-send-failed";
import { ASK_SCORE_TIMING } from "./ask-score-timing";

export type AskScoreStatus =
  | { kind: "thinking" | "queued" | "sending"; text: string; animated: true }
  | { kind: "stale" | "waiting"; text: string; animated: false }
  | { kind: "failed"; text: string; animated: false; reason: string | null };

type StatusTurn = Pick<AskScoreTurn, "answer" | "status" | "createdAt" | "delivery" | "sendingAt" | "failureReason" | "held">;

// The status line under the unanswered question turns[index] (turns are oldest first), at server time "now". Past the stale
// age there are no dots: a moving indicator on a question that may never be answered would be a lie. "Queued" shows only
// while an older question of the same person is still open and recent, because Score takes them one at a time; the link's
// own status is set once at send and never updated, so on its own it would say "queued" for as long as the question is open.
// When the window has stopped reloading (watchOver: watch ended or failures) an open question is "Still open in Score" whatever
// its age, because nothing will update the row any more: "Thinking" with moving dots would be a lie.
// A question that waits for a person in Score says so, without dots: nothing moves until somebody answers there.
// A question that did not reach Score is kept, with the reason and a Retry. Ages count from the latest send (a Retry starts it again).
export function askScoreStatus(turns: readonly StatusTurn[], index: number, now: Date, watchOver: boolean): AskScoreStatus {
  const recent = (turn: StatusTurn) => now.getTime() - new Date(turn.sendingAt ?? turn.createdAt).getTime() < ASK_SCORE_TIMING.staleMs;
  const turn = turns[index];
  // How the send went comes first: a question that never reached Score has nothing to wait for, and one still on its way says so.
  if (askScoreSendFailed(turn, now)) return { kind: "failed", text: "Couldn't send this question to Score.", animated: false, reason: turn.failureReason };
  if (turn.delivery === "sending") return { kind: "sending", text: "Sending", animated: true };
  if (turn.held === "waiting" && !watchOver) return { kind: "waiting", text: "Waiting for a person in Score", animated: false };
  if (watchOver || !recent(turn)) return { kind: "stale", text: "Still open in Score", animated: false };
  if (turn.held === "queued") return { kind: "queued", text: "Queued behind an earlier question in Score", animated: true };
  const olderOpen = turns.slice(0, index).some((other) => !other.answer && recent(other));
  return turn.status === "QUEUED" && olderOpen
    ? { kind: "queued", text: "Queued behind an earlier question in Score", animated: true }
    : { kind: "thinking", text: "Thinking", animated: true };
}
