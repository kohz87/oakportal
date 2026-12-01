import { neutraliseMarkdown } from "@/lib/markdown/neutralise-markdown";
import type { AskScoreHistoryRow } from "@/lib/score/ask-score-history";
import { formatDateTime } from "@/lib/time/format-date-time";

// The questions as one Markdown file. The question goes on one line in the heading (a line break would end the heading);
// the answer is Score's own Markdown, made safe for a viewer (no raw HTML, no scripted links, no remote images). When a search
// was used, a first line says the file is filtered; when the row cap cut the list, a line says so.
export function buildAskScoreMarkdown(rows: readonly AskScoreHistoryRow[], truncated = false, filtered = false): string {
  const parts = rows.map((row) => {
    const heading = "## " + formatDateTime(row.createdAt) + " — " + neutraliseMarkdown(row.question.replace(/\s+/g, " ").trim());
    const answer = row.answer ? neutraliseMarkdown(row.answer) : "_Not answered yet._";
    const footer = row.answer ? "Answered by Score" + (row.answeredAt ? " · " + formatDateTime(row.answeredAt) : "") : "";
    return [heading, answer, footer].filter((part) => part !== "").join("\n\n");
  });
  const filter = filtered ? "_Filtered: this file holds only the questions that matched a search, not everything you asked._\n\n" : "";
  if (parts.length === 0) return filter + "No questions.\n";
  const note = truncated ? "_This file holds only the newest " + rows.length + " matching questions. Search for a narrower set to export the rest._\n\n" : "";
  return filter + note + parts.join("\n\n") + "\n";
}
