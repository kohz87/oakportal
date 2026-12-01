import type { AskScoreTurn } from "@/lib/score/ask-score-turn";
import { ASK_SCORE_TIMING } from "./ask-score-timing";
import { askScoreSendFailed } from "@/lib/score/ask-score-send-failed";
import { askScoreWatchOver } from "./ask-score-watch-over";

export interface AskScorePollDelayInput {
  turns: readonly Pick<AskScoreTurn, "answer" | "createdAt" | "delivery" | "sendingAt">[];
  /** Server time (the window's copy of it), so a wrong clock in the browser cannot change a question's age. */
  now: Date;
  /** Time since the window opened or the newest question was sent, whichever is later; a duration, so it needs no server time. */
  watchedMs: number;
  /** Loads that failed in a row. */
  failures: number;
}

// Milliseconds until the next reload, or null when the window should stop. It stops after 15 minutes of watching, and
// after the fifth failed load in a row; after a failure it retries on the backoff. Otherwise only unanswered questions
// younger than the stale age count, and the youngest sets the pace (fast while it is new, then slower).
export function askScorePollDelay({ turns, now, watchedMs, failures }: AskScorePollDelayInput): number | null {
  const t = ASK_SCORE_TIMING;
  if (askScoreWatchOver(watchedMs, failures)) return null;
  if (failures > 0) return t.backoffMs[Math.min(failures, t.backoffMs.length) - 1];
  let youngest: number | null = null;
  for (const turn of turns) {
    if (turn.answer) continue;
    // Not sent: nothing will arrive for it, so it needs no reloads.
    if (askScoreSendFailed(turn, now)) continue;
    const age = now.getTime() - new Date(turn.sendingAt ?? turn.createdAt).getTime();
    if (age >= t.staleMs) continue;
    if (youngest === null || age < youngest) youngest = age;
  }
  if (youngest === null) return null;
  return youngest < t.fastPhaseMs ? t.fastMs : t.slowMs;
}
