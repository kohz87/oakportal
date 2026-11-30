import type { AskScoreHistoryRow } from "@/lib/score/ask-score-history";
import { askScoreHistoryStatus } from "@/lib/score/ask-score-history-status";
import { escapeCsvCell } from "@/server/audit-log/escape-csv-cell";

const HEADER = ["asked_at", "question", "answered_at", "answer", "status"];

// The questions as RFC 4180 CSV: every field quoted, quotes doubled, CRLF line ends. escapeCsvCell also puts an apostrophe in
// front of a cell that starts like a spreadsheet formula (= + - @ tab CR), so a question or answer cannot run as one.
export function buildAskScoreCsv(rows: readonly AskScoreHistoryRow[]): string {
  const lines = [HEADER.map(escapeCsvCell).join(",")];
  for (const row of rows) {
    const cells = [
      row.createdAt.toISOString(),
      row.question,
      row.answeredAt ? row.answeredAt.toISOString() : "",
      row.answer ?? "",
      askScoreHistoryStatus(row),
    ];
    lines.push(cells.map(escapeCsvCell).join(","));
  }
  return lines.join("\r\n") + "\r\n";
}
