"use client";

import { Pill } from "@/components/ui";
import { ScoreMarkdown } from "@/components/shell/ask-score/ScoreMarkdown";
import type { AskScoreHistoryRow } from "@/lib/score/ask-score-history";
import { askScoreHistoryStatus } from "@/lib/score/ask-score-history-status";
import { formatDateTime } from "@/lib/time/format-date-time";

const STATUS = { answered: ["green", "Answered"], queued: ["amber", "Queued"], waiting: ["blue", "Waiting for Score"], "not sent": ["red", "Not sent"] } as const;

// One question with Score's answer under it, drawn as Markdown like in the window. Client side because ScoreMarkdown is.
export function QuestionHistoryItem({ row }: { row: AskScoreHistoryRow }) {
  const [tone, label] = STATUS[askScoreHistoryStatus(row)];
  return (
    <li className="qh-item">
      <div className="qh-meta">
        <span className="s">Asked {formatDateTime(new Date(row.createdAt))}</span>
        <Pill tone={tone}>{label}</Pill>
      </div>
      <p className="qh-q">{row.question}</p>
      {row.answer ? (
        <div className="qh-a">
          <ScoreMarkdown text={row.answer} />
          <span className="s">Answered by Score{row.answeredAt ? " · " + formatDateTime(new Date(row.answeredAt)) : ""}</span>
        </div>
      ) : null}
    </li>
  );
}
