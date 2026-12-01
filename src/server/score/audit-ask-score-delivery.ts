import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

export interface AskScoreDeliveryAudit {
  questionId: string;
  attempt: "first" | "retry";
  result:
    | { sent: true; jobId: string | null; queueId: string | null }
    | { sent: false; code: string };
}

// One audit row for each send of a question: sent (with the job or queue id) or failed (with the reason code, never the
// question). The save itself is audited as "Asked Score" when the row is made.
export async function auditAskScoreDelivery(ctx: Ctx, input: AskScoreDeliveryAudit): Promise<void> {
  const scoreCtx: Ctx = { ...ctx, channel: "score" };
  const again = input.attempt === "retry";
  const { result } = input;
  await getScopedDb(ctx).$transaction(async (tx) => {
    await writeAudit(tx, scoreCtx, {
      action: result.sent ? "ASK_SCORE_SENT" : "ASK_SCORE_SEND_FAILED",
      resource: "ask",
      resourceId: input.questionId,
      summary: result.sent
        ? again ? "Sent a question to Score again" : "Sent a question to Score"
        : again ? "A question could not be sent to Score again" : "A question could not be sent to Score",
      after: result.sent
        ? { questionId: input.questionId, attempt: input.attempt, jobId: result.jobId, queueId: result.queueId }
        : { questionId: input.questionId, attempt: input.attempt, code: result.code },
    });
  });
}
