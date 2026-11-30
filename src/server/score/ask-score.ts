import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { ScoreActionState } from "@/lib/score/score-action-state";
import { deriveQuestionId } from "@/lib/score/derive-question-id";
import { deriveWebhookId } from "@/lib/score/derive-webhook-id";
import { assertScorePerson } from "./assert-score-person";
import { askScoreSchema } from "./schemas";
import { buildAskPayload } from "./build-ask-payload";
import { callScoreTrigger } from "./call-score-trigger";
import { loadScoreTrigger } from "./load-score-trigger";
import { recordScoreHandoff } from "./record-score-handoff";

export type AskScoreResult = Pick<ScoreActionState, "jobId" | "queueId"> & { status: "SENT" | "QUEUED" };

// Sends a question to Score through the ASK_SCORE trigger. The answer comes back with the post_score_reply tool; drafts come back as proposals.
export async function askScore(ctx: Ctx, input: unknown): Promise<AskScoreResult> {
  const data = parseOrThrow(askScoreSchema, input);
  assertScorePerson(ctx);
  await loadScoreTrigger(ctx, "ASK_SCORE");
  let companyName: string | null = null;
  const companyId = data.pageContext.companyId ?? null;
  if (companyId) {
    await requirePermission(ctx, "companies", "read");
    const company = await getScopedDb(ctx).company.findFirst({
      where: { id: companyId, deletedAt: null },
      select: { name: true },
    });
    if (!company) throw new NotFoundError("Company not found.");
    companyName = company.name;
  }
  if (data.question.trim() === "") throw new ValidationError("Type a question first.");
  // The row is created only after Score takes the call (a failed send leaves no row), so its id is made first and used
  // for both the trigger body and the row. It comes from the webhook-id: Score keeps the body of the first call with a
  // webhook-id, so a same-minute retry must send the id the row will carry.
  const webhookId = deriveWebhookId({ kind: "ASK_SCORE", resourceId: companyId, userId: ctx.userId, detail: data.question });
  const questionId = deriveQuestionId(ctx.workspaceId, webhookId);
  const body = buildAskPayload({
    questionId,
    question: data.question,
    path: data.pageContext.path,
    title: data.pageContext.title,
    companyName,
  });
  const outcome = await callScoreTrigger(ctx, {
    kind: "ASK_SCORE",
    body,
    webhookId,
  });
  const queued = outcome.kind === "queued" ? { queueId: outcome.queueId } : null;
  const started = outcome.kind === "started" ? { jobId: outcome.jobId } : null;
  await recordScoreHandoff(ctx, {
    id: questionId,
    kind: "ASK_SCORE",
    resource: "ask",
    resourceId: companyId,
    started,
    queued,
    question: data.question,
    pageContext: { path: data.pageContext.path, title: data.pageContext.title, companyId },
    auditAction: "ASKED_SCORE",
    summary: "Asked Score",
  });
  return queued
    ? { status: "QUEUED", queueId: queued.queueId, jobId: null }
    : { status: "SENT", jobId: started?.jobId ?? null, queueId: null };
}
