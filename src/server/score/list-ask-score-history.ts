import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ASK_SCORE_HISTORY_PAGE_SIZE, type AskScoreHistoryPage } from "@/lib/score/ask-score-history";
import { askScoreRowNotSent } from "@/lib/score/ask-score-row-not-sent";
import { assertScorePerson } from "./assert-score-person";
import { buildAskScoreHistoryWhere } from "./build-ask-score-history-where";

// One page of the person's own Ask Score questions, newest first, hidden ones included (Clear only hides them from the window).
export async function listAskScoreHistory(ctx: Ctx, input: { q: string; page: number }): Promise<AskScoreHistoryPage> {
  const userId = assertScorePerson(ctx);
  const db = getScopedDb(ctx);
  const where = buildAskScoreHistoryWhere(userId, input.q);
  const total = await db.scoreJobLink.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / ASK_SCORE_HISTORY_PAGE_SIZE));
  const page = Math.min(Math.max(1, Math.floor(input.page) || 1), pageCount);
  const rows = await db.scoreJobLink.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * ASK_SCORE_HISTORY_PAGE_SIZE,
    take: ASK_SCORE_HISTORY_PAGE_SIZE,
    select: { id: true, question: true, answer: true, answeredAt: true, createdAt: true, status: true, pageContext: true, jobId: true, queueId: true },
  });
  return { rows: rows.map(({ pageContext, ...row }) => ({ ...row, question: row.question ?? "", notSent: askScoreRowNotSent({ ...row, pageContext }, new Date()) })), total, page, pageCount };
}
