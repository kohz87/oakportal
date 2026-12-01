import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { AskScoreTurn } from "@/lib/score/ask-score-turn";
import { readAskScoreSendMarks } from "@/lib/score/read-ask-score-send-state";
import { assertScorePerson } from "./assert-score-person";

// The person's own latest 20 Ask Score questions that Clear has not hidden, with their answers, oldest first (the order the
// window shows them). Like listScoreJobs, questions are shown only to the person who asked them; no one else's are ever returned.
export async function listAskScoreTurns(ctx: Ctx): Promise<AskScoreTurn[]> {
  const userId = assertScorePerson(ctx);
  const rows = await getScopedDb(ctx).scoreJobLink.findMany({
    where: { kind: "ASK_SCORE", createdById: userId, hiddenAt: null, question: { not: null } },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { id: true, question: true, answer: true, answeredAt: true, createdAt: true, status: true, pageContext: true },
  });
  return rows.reverse().map(({ pageContext, ...row }) => {
    const marks = readAskScoreSendMarks(pageContext);
    return { ...row, question: row.question ?? "", delivery: marks.delivery, sendingAt: marks.sendingAt, failureReason: marks.reason };
  });
}
