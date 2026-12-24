"use client";

import { Pill } from "@/components/ui";
import { ScoreMarkdown } from "@/components/shell/ask-score/ScoreMarkdown";
import type { AskScoreHistoryRow } from "@/lib/score/ask-score-history";
import { askScoreHistoryStatus } from "@/lib/score/ask-score-history-status";
import { ASK_SCORE_STATUS_LABELS } from "@/lib/score/ask-score-status-labels";
import type { ScoreWorkState } from "@/lib/score/score-work-state";
import { formatDateTime } from "@/lib/time/format-date-time";

const TONES = { answered: "green", sent: "blue", "not sent": "red", queued: "amber", working: "blue", waiting: "amber", ended: "grey" } as const;

// One question with Score's answer under it, drawn as Markdown like in the window. Client side because ScoreMarkdown is.
export function QuestionHistoryItem({ row, state = null }: { row: AskScoreHistoryRow; state?: ScoreWorkState | null }) {
  const status = askScoreHistoryStatus(row, state);
  return (
    <li className="qh-item">
      <div className="qh-meta">
        <span className="s">Asked {formatDateTime(new Date(row.createdAt))}</span>
        <Pill tone={TONES[status]}>{ASK_SCORE_STATUS_LABELS[status]}</Pill>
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
