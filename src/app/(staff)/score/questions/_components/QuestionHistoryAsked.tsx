import { requireCtx } from "@/lib/auth/require-ctx";
import type { AskScoreHistoryRow } from "@/lib/score/ask-score-history";
import { loadScoreWorkStates } from "@/server/score/load-score-work-states";
import { QuestionHistoryList } from "./QuestionHistoryList";

// Asks Score how this page's unanswered questions stand, then shows the list.
export async function QuestionHistoryAsked({ rows }: { rows: readonly AskScoreHistoryRow[] }) {
  const open = rows.filter((row) => !row.answer && !row.notSent);
  const states = await loadScoreWorkStates(
    await requireCtx(),
    open.map((row) => ({ id: row.id, kind: "ASK_SCORE", jobId: row.jobId ?? null, queueId: row.queueId ?? null, answered: false })),
  );
  return <QuestionHistoryList rows={rows} states={states} />;
}
