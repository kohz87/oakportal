import type { Ctx } from "@/lib/ctx/types";
import { askScoreRowNotSent } from "@/lib/score/ask-score-row-not-sent";
import { getScopedDb } from "@/lib/db/scoped";
import { ASK_SCORE_EXPORT_LIMIT, type AskScoreHistoryRow } from "@/lib/score/ask-score-history";
import { assertScorePerson } from "./assert-score-person";
import { buildAskScoreHistoryWhere } from "./build-ask-score-history-where";

// The person's own questions for a download (all, or those matching the search), newest first, capped at ASK_SCORE_EXPORT_LIMIT.
// One extra row is read so `truncated` says whether the cap cut the list, as the audit log export does.
export async function exportAskScoreHistory(ctx: Ctx, q: string): Promise<{ rows: AskScoreHistoryRow[]; truncated: boolean }> {
  const userId = assertScorePerson(ctx);
  const found = await getScopedDb(ctx).scoreJobLink.findMany({
    where: buildAskScoreHistoryWhere(userId, q),
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: ASK_SCORE_EXPORT_LIMIT + 1,
    select: { id: true, question: true, answer: true, answeredAt: true, createdAt: true, status: true, pageContext: true },
  });
  const rows = found.slice(0, ASK_SCORE_EXPORT_LIMIT).map(({ pageContext, ...row }) => ({ ...row, question: row.question ?? "", notSent: askScoreRowNotSent({ ...row, pageContext }, new Date()) }));
  return { rows, truncated: found.length > ASK_SCORE_EXPORT_LIMIT };
}
