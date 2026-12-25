import { complete } from "@/lib/ai/complete";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { loadFormQuestions } from "@/server/forms/asked/load-form-questions";
import { responseQuestions } from "@/server/forms/asked/response-questions";
import { toAnswerFields } from "@/server/forms/to-answer-fields";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import type { AutomationActionInput, AutomationActionOutput } from "../action-adapter";
import { aiReviewConfigSchema } from "./ai-review-config-schema";
import { answersForReview } from "./answers-for-review";
import { buildAiReviewMessages } from "./build-ai-review-messages";
import { parseAiReviewReply, AI_REPLY_UNREADABLE } from "./parse-ai-review-reply";
import { storedReviewIsFinal } from "./stored-review-is-final";
import { withinAiTimeLimit } from "./within-ai-time-limit";
import { AI_REVIEW_TIMEOUT_MS } from "./ai-review-constants";
import { writeAiReview } from "./write-ai-review";

const MAX_ATTACHMENT_NAMES = 20;
const MAX_NAME_LENGTH = 240;
const REVIEW_MAX_TOKENS = 4000;

// The AI_REVIEW step. A completed review stored with this step's runKey means the work is done, so the AI is not called again on a repeat.
// A failed one is not final, so a staff Retry calls the AI again. The lease that runs the step is the only claim; a crash during the AI call
// costs at most one more call. A reply that cannot be read is stored as failed and the step goes to Needs attention (permanent).
export async function runAiReviewStep(input: AutomationActionInput): Promise<AutomationActionOutput> {
  const settings = aiReviewConfigSchema.safeParse(input.config ?? {});
  if (!settings.success) throw new ValidationError("This step's settings are not valid. Edit the step and save it again.");
  const submissionId = input.subject.id;
  const scoped = getScopedDb(input.ctx);
  const row = await scoped.formSubmission.findFirst({
    where: { id: submissionId, deletedAt: null },
    select: { id: true, formId: true, answers: true, askedQuestions: true, metadata: true, respondentName: true, respondentEmail: true, submittedAt: true },
  });
  if (!row) throw new NotFoundError("The response no longer exists.");
  if (storedReviewIsFinal(row.metadata, input.effectKey)) return { outputKind: "aiReview", outputRef: submissionId };

  const form = await scoped.form.findFirst({ where: { id: row.formId }, select: { title: true, description: true } });
  const asked = responseQuestions({ today: await loadFormQuestions(input.ctx, row.formId), asked: row.askedQuestions, answers: row.answers });
  // A question known only by its answer key tells the reviewer nothing and may hide what the answer is, so it is not sent.
  const storedFields = [...asked.fields, ...asked.removed.filter((field) => !asked.leftovers.has(field.key))];
  // Two queries: the scoped client refuses a relation select from FormUpload to its file.
  const uploads = await scoped.formUpload.findMany({ where: { submissionId }, select: { fileId: true } });
  const files = await scoped.storedFile.findMany({ where: { id: { in: uploads.map((upload) => upload.fileId) } }, select: { name: true } });
  const names = files.map((file) => maskIdText(file.name).slice(0, MAX_NAME_LENGTH)).slice(0, MAX_ATTACHMENT_NAMES);
  const fields = toAnswerFields(storedFields).map((field, index) => ({ ...field, options: storedFields[index]!.options }));
  const answers = answersForReview(fields, (row.answers ?? {}) as Record<string, unknown>);
  const messages = buildAiReviewMessages({
    formTitle: form?.title ?? "Form",
    formDescription: form?.description ?? null,
    submissionId,
    submittedAt: row.submittedAt.toISOString(),
    respondentName: row.respondentName ? maskIdText(row.respondentName) : null,
    respondentEmail: row.respondentEmail,
    answers,
    customContext: settings.data.customContext,
    unsupportedAttachmentNames: settings.data.includeAttachmentNames ? names : [],
  });

  // The signal ends the request itself; withinAiTimeLimit stops the wait even if a provider ignores it.
  const signal = AbortSignal.timeout(AI_REVIEW_TIMEOUT_MS);
  const result = await withinAiTimeLimit(complete(input.ctx, { purpose: "form-review", messages, maxTokens: REVIEW_MAX_TOKENS, signal }));
  const origin = { automationId: input.automationId, runId: input.runId, ownerUserId: input.ownerUserId };
  const base = { runKey: input.effectKey, model: result.model, processedAt: new Date().toISOString(), unsupportedAttachmentNames: names };
  let review;
  try {
    review = parseAiReviewReply(result.text);
  } catch (err) {
    await writeAiReview(input.ctx, submissionId, { ...base, outcome: { status: "failed", error: AI_REPLY_UNREADABLE } }, origin, input.claim);
    throw err;
  }
  await writeAiReview(input.ctx, submissionId, { ...base, outcome: { status: "completed", review } }, origin, input.claim);
  return { outputKind: "aiReview", outputRef: submissionId };
}
