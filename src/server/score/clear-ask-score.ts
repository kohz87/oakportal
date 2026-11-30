import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { assertScorePerson } from "./assert-score-person";

// Clear in the Ask Score window: hides the person's own questions that are still shown. Nothing is deleted; the Earlier
// questions page lists them all. The audit row holds the count only, never the question text.
export async function clearAskScore(ctx: Ctx): Promise<{ cleared: number }> {
  const userId = assertScorePerson(ctx);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const { count } = await tx.scoreJobLink.updateMany({
      where: { kind: "ASK_SCORE", createdById: userId, hiddenAt: null, question: { not: null } },
      data: { hiddenAt: new Date() },
    });
    if (count > 0) {
      await writeAudit(tx, ctx, {
        action: "ASK_SCORE_CLEARED",
        resource: "ask",
        summary: "Cleared " + count + (count === 1 ? " question" : " questions") + " from the Ask Score window",
        after: { count },
      });
    }
    return { cleared: count };
  });
}
