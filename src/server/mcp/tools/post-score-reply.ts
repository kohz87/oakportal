import { z } from "zod";
import { writeAudit } from "@/lib/audit/write-audit";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { assertNoSensitiveText } from "@/lib/score/assert-no-sensitive-text";
import { defineMcpTool } from "../define-mcp-tool";

export const postScoreReplyTool = defineMcpTool({
  name: "post_score_reply",
  inputShape: {
    questionId: z.string().trim().min(1).max(64),
    answer: z.string().trim().min(1).max(4000),
  },
  run: async (ctx, args) => {
    // Ask Score questions have no permission resource of their own; "mcp" is the resource of Setup > MCP and agents,
    // where the ASK_SCORE trigger is saved, so a token whose creator may read it may answer.
    await requirePermission(ctx, "mcp", "read");
    // The answer goes back to a person's screen and is stored, so it gets the same ID-number and secret check as a trigger body.
    assertNoSensitiveText(args.answer, "Remove ID numbers and secrets from the answer before posting it.");
    const db = getScopedDb(ctx);
    const question = await db.scoreJobLink.findFirst({
      where: { id: args.questionId, kind: "ASK_SCORE" },
      select: { id: true, answeredAt: true },
    });
    if (!question) throw new NotFoundError("No such Ask Score question.");
    const replaced = question.answeredAt !== null;
    await db.$transaction(async (tx) => {
      await tx.scoreJobLink.update({
        where: { id: question.id },
        data: { answer: args.answer, answeredAt: new Date(), answeredBy: (ctx.actorName ?? "Score").slice(0, 120) },
      });
      // The answer text stays out of the audit row: it lives on the question, which only the person who asked can read.
      await writeAudit(tx, ctx, {
        action: "ASK_SCORE_ANSWERED",
        resource: "ask",
        resourceId: question.id,
        summary: replaced ? "Score replaced its answer to a question" : "Score answered a question",
        after: { questionId: question.id, replaced },
      });
    });
    return { answered: true, questionId: question.id, replaced };
  },
});
