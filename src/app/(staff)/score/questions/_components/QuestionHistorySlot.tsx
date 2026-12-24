import { Suspense } from "react";
import type { AskScoreHistoryRow } from "@/lib/score/ask-score-history";
import { QuestionHistoryAsked } from "./QuestionHistoryAsked";
import { QuestionHistoryList } from "./QuestionHistoryList";

export interface QuestionHistorySlotProps {
  rows: readonly AskScoreHistoryRow[];
  q: string;
  page: number;
}

// The questions at once, and how they stand in Score when it has answered. The key is the search and the page: without it, React would keep the old
// page on the screen until Score has answered about the next.
export function QuestionHistorySlot({ rows, q, page }: QuestionHistorySlotProps) {
  return (
    <Suspense key={q + ":" + page} fallback={<QuestionHistoryList rows={rows} />}>
      <QuestionHistoryAsked rows={rows} />
    </Suspense>
  );
}
