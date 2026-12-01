import type { Ctx } from "@/lib/ctx/types";
import { logger } from "@/lib/log/logger";
import { askScoreFailureReason } from "./ask-score-failure-reason";
import { auditAskScoreDelivery, type AskScoreDeliveryAudit } from "./audit-ask-score-delivery";
import { callScoreTrigger } from "./call-score-trigger";
import { markAskScoreDelivery } from "./mark-ask-score-delivery";
import type { PreparedAskScore } from "./prepare-ask-score";
import { withScoreDeadline } from "./with-score-deadline";

// How long the call to Score may take in all (lookup, connection and answer) before the question is marked as not sent.
export const ASK_SCORE_SEND_DEADLINE_MS = 30_000;

export type AskScoreDeliveryResult = { status: "SENT" | "QUEUED"; jobId: string | null; queueId: string | null };

// Sends a saved question to Score and records the result on its row (sent or queued, or "failed" with a short reason, and the
// error is then thrown) and in the audit trail, for a Retry as well. The question row is never removed, so the window can show it with a Retry.
export async function deliverAskScore(ctx: Ctx, prepared: PreparedAskScore): Promise<AskScoreDeliveryResult> {
  const { questionId, webhookId, body, pageContext, attempt } = prepared;
  const audit = (result: AskScoreDeliveryAudit["result"]) =>
    auditAskScoreDelivery(ctx, { questionId, attempt, result }).catch((auditErr: unknown) => {
      logger.error("Ask Score delivery could not be audited", { questionId, error: String(auditErr) });
    });
  let outcome: Awaited<ReturnType<typeof callScoreTrigger>>;
  try {
    outcome = await withScoreDeadline(callScoreTrigger(ctx, { kind: "ASK_SCORE", body, webhookId }), ASK_SCORE_SEND_DEADLINE_MS);
  } catch (err) {
    const reason = askScoreFailureReason(err);
    await markAskScoreDelivery(ctx, questionId, { pageContext, delivery: "failed", reason: reason.text }).catch((markErr: unknown) => {
      logger.error("Ask Score question could not be marked as not sent", { questionId, error: String(markErr) });
    });
    await audit({ sent: false, code: reason.code });
    throw err;
  }
  await markAskScoreDelivery(ctx, questionId, { pageContext, delivery: null, outcome });
  const jobId = outcome.kind === "started" ? outcome.jobId : null;
  const queueId = outcome.kind === "queued" ? outcome.queueId : null;
  await audit({ sent: true, jobId, queueId });
  return outcome.kind === "queued" ? { status: "QUEUED", queueId, jobId: null } : { status: "SENT", jobId, queueId: null };
}
