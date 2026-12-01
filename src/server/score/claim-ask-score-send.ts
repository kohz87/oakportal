import type { Ctx } from "@/lib/ctx/types";
import type { Prisma } from "@/generated/prisma/client";
import { getScopedDb } from "@/lib/db/scoped";
import { assertScorePerson } from "./assert-score-person";
import type { AskScorePageContext } from "./mark-ask-score-delivery";

// Takes a question that did not reach Score for a new send: marks it "sending" only if the row still holds exactly the
// pageContext that was read and has no answer, so two Retry clicks (or two tabs) cannot both pass. True for the one that won.
export async function claimAskScoreSend(ctx: Ctx, id: string, current: unknown, next: AskScorePageContext): Promise<boolean> {
  const userId = assertScorePerson(ctx);
  const { count } = await getScopedDb(ctx).scoreJobLink.updateMany({
    where: { id, kind: "ASK_SCORE", createdById: userId, answer: null, pageContext: { equals: current as Prisma.InputJsonValue } },
    data: { pageContext: { ...next, delivery: "sending" } },
  });
  return count === 1;
}
