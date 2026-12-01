import { markdownToPlainText } from "@/lib/markdown/markdown-to-plain-text";
import type { AskScoreHistoryRow } from "@/lib/score/ask-score-history";
import { askScoreHistoryStatus } from "@/lib/score/ask-score-history-status";
import { ASK_SCORE_STATUS_LABELS } from "@/lib/score/ask-score-status-labels";
import { formatDateTime } from "@/lib/time/format-date-time";
import { escapeCsvCell } from "@/server/audit-log/escape-csv-cell";

const HEADER = ["Asked", "Question", "Answered", "Answer", "Status"];

// The questions as RFC 4180 CSV: every field quoted, quotes doubled, CRLF line ends. Times read like the screen ("1 Dec 2026,
// 14:05", Singapore time), the answer is plain text, and the status is a word. escapeCsvCell also puts an apostrophe in front of
// a cell that starts like a spreadsheet formula (= + - @ tab CR), so a question or answer cannot run as one.
export function buildAskScoreCsv(rows: readonly AskScoreHistoryRow[]): string {
  const lines = [HEADER.map(escapeCsvCell).join(",")];
  for (const row of rows) {
    const cells = [
      formatDateTime(row.createdAt),
      row.question,
      row.answeredAt ? formatDateTime(row.answeredAt) : "",
      row.answer ? markdownToPlainText(row.answer) : "",
      ASK_SCORE_STATUS_LABELS[askScoreHistoryStatus(row)],
    ];
    lines.push(cells.map(escapeCsvCell).join(","));
  }
  return lines.join("\r\n") + "\r\n";
}
