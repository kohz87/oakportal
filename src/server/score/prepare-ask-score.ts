import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { askScoreRowNotSent } from "@/lib/score/ask-score-row-not-sent";
import { deriveQuestionId } from "@/lib/score/derive-question-id";
import { deriveWebhookId } from "@/lib/score/derive-webhook-id";
import { readAskScorePageContext } from "@/lib/score/read-ask-score-page-context";
import { assertScorePerson } from "./assert-score-person";
import { buildAskPayload } from "./build-ask-payload";
import { claimAskScoreSend } from "./claim-ask-score-send";
import { loadScoreTrigger } from "./load-score-trigger";
import type { AskScorePageContext } from "./mark-ask-score-delivery";
import { recordScoreHandoff } from "./record-score-handoff";
import { askScoreSchema } from "./schemas";

export interface PreparedAskScore {
  questionId: string;
  webhookId: string;
  body: string;
  pageContext: AskScorePageContext;
  /** "retry" when the send takes up a question that did not reach Score the first time. */
  attempt: "first" | "retry";
}

const BUSY = "This question is already being sent, or Score has already answered it.";

// Checks a question and saves it, marked "sending", before anything is sent to Score, so a send that hangs or fails
// never loses it. The row id is made first and goes out in the trigger body (Score hands it back with the answer). It
// comes from the webhook-id: Score keeps the body of the first call with a webhook-id, so a same-minute retry must send
// the id the row carries. A retry (retryId) takes up the person's own unanswered question that failed or is stuck "sending";
// the send is built from that row, not from what the browser posted, and only one of two simultaneous retries wins.
export async function prepareAskScore(ctx: Ctx, input: unknown): Promise<PreparedAskScore> {
  const data = parseOrThrow(askScoreSchema, input);
  const userId = assertScorePerson(ctx);
  await loadScoreTrigger(ctx, "ASK_SCORE");
  const db = getScopedDb(ctx);
  const now = new Date();
  const saved = data.retryId
    ? await db.scoreJobLink.findFirst({
        where: { id: data.retryId, kind: "ASK_SCORE", createdById: userId },
        select: { id: true, question: true, answer: true, createdAt: true, pageContext: true },
      })
    : null;
  const savedPage = saved ? readAskScorePageContext(saved.pageContext) : null;
  if (saved && (!savedPage || !saved.question)) throw new ValidationError("This question can't be sent again. Ask it again instead.");
  if (saved && !askScoreRowNotSent(saved, now)) throw new ValidationError(BUSY);
  const question = saved ? (saved.question ?? "") : data.question;
  const path = savedPage?.path ?? data.pageContext.path;
  const title = savedPage ? savedPage.title : data.pageContext.title;
  const companyId = savedPage ? savedPage.companyId : (data.pageContext.companyId ?? null);
  if (question.trim() === "") throw new ValidationError("Type a question first.");
  let companyName: string | null = null;
  if (companyId) {
    await requirePermission(ctx, "companies", "read");
    const company = await db.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { name: true } });
    if (!company) throw new NotFoundError("Company not found.");
    companyName = company.name;
  }
  const pageContext: AskScorePageContext = { path, title, companyId, sendingAt: now.toISOString() };
  const webhookId = deriveWebhookId({
    kind: "ASK_SCORE",
    resourceId: companyId,
    userId: ctx.userId,
    detail: saved ? question + "|retry:" + saved.id + "|" + pageContext.sendingAt : question,
  });
  const questionId = saved?.id ?? deriveQuestionId(ctx.workspaceId, webhookId);
  let attempt: PreparedAskScore["attempt"] = saved ? "retry" : "first";
  const existing = saved ?? (await db.scoreJobLink.findFirst({
    where: { id: questionId, createdById: userId },
    select: { id: true, answer: true, createdAt: true, pageContext: true },
  }));
  if (!existing) {
    await recordScoreHandoff(ctx, {
      id: questionId,
      kind: "ASK_SCORE",
      resource: "ask",
      resourceId: companyId,
      started: null,
      queued: null,
      question,
      pageContext: { ...pageContext, delivery: "sending" },
      auditAction: "ASKED_SCORE",
      summary: "Asked Score",
    });
  } else if (saved || askScoreRowNotSent(existing, now)) {
    // The same question asked again after it failed counts as a retry; either way only one send may take the row.
    if (!(await claimAskScoreSend(ctx, questionId, existing.pageContext, pageContext))) throw new ValidationError(BUSY);
    attempt = "retry";
  }
  const body = buildAskPayload({ questionId, question, path, title, companyName });
  return { questionId, webhookId, body, pageContext, attempt };
}
