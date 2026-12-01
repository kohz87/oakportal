import type { AskScoreHistoryRow } from "./ask-score-history";

// The plain word for a question's state, shared by the page and the CSV so they never disagree. An answer wins over how Score took the question, and a question that never reached Score says so.
export function askScoreHistoryStatus(row: Pick<AskScoreHistoryRow, "answer" | "status" | "notSent">): "answered" | "queued" | "waiting" | "not sent" {
  if (row.answer) return "answered";
  if (row.notSent) return "not sent";
  return row.status === "QUEUED" ? "queued" : "waiting";
}
