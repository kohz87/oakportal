import type { AskScoreHistoryRow } from "./ask-score-history";
import type { ScoreWorkState } from "./score-work-state";

export type AskScoreHistoryStatus = "answered" | "sent" | "not sent" | ScoreWorkState;

// The plain word for a question's state, shared by the page and the CSV so they never disagree. An answer wins over everything, and a question that never reached Score says so.
// Without a word from Score (the downloads never ask) it says only that the question was sent: how Score took it then says nothing about now.
export function askScoreHistoryStatus(row: Pick<AskScoreHistoryRow, "answer" | "notSent">, state: ScoreWorkState | null = null): AskScoreHistoryStatus {
  if (row.answer) return "answered";
  if (row.notSent) return "not sent";
  return state ?? "sent";
}
