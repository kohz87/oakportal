import type { AskScoreHistoryRow } from "@/lib/score/ask-score-history";
import type { ScoreWorkState } from "@/lib/score/score-work-state";
import { QuestionHistoryItem } from "./QuestionHistoryItem";

export interface QuestionHistoryListProps {
  rows: readonly AskScoreHistoryRow[];
  // How the unanswered ones stand in Score, by question id, once asked.
  states?: ReadonlyMap<string, ScoreWorkState | null>;
}

// One page of the person's questions, newest first.
export function QuestionHistoryList({ rows, states }: QuestionHistoryListProps) {
  return (
    <ul className="qh-list">
      {rows.map((row) => (
        <QuestionHistoryItem key={row.id} row={row} state={states?.get(row.id) ?? null} />
      ))}
    </ul>
  );
}
