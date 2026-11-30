import type { AskScoreHistoryRow } from "./ask-score-history";

// The plain word for a question's state, shared by the page and the CSV so they never disagree. An answer wins over how Score took the question.
export function askScoreHistoryStatus(row: Pick<AskScoreHistoryRow, "answer" | "status">): "answered" | "queued" | "waiting" {
  if (row.answer) return "answered";
  return row.status === "QUEUED" ? "queued" : "waiting";
}
