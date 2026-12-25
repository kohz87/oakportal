import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadLinkViews } from "./responses/load-link-views";
import { loadResponseLinks } from "./responses/load-response-links";
import { readResponseTags } from "./responses/read-response-tags";
import { readReviewState } from "./responses/read-review-state";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { submissionRefSchema } from "./schemas";
import { withoutIdNumberMatch } from "./without-id-number-match";
import { listSubmissionUploads } from "./list-submission-uploads";
import { loadEditedQuestions } from "./asked/load-edited-questions";
import { loadFormQuestions } from "./asked/load-form-questions";
import { responseQuestions } from "./asked/response-questions";
import { nameSubmissionFiles } from "./pdf/name-submission-files";
import { maskedAnswerRecord } from "./export/masked-answer-record";
import { hasIdNumberJson } from "@/lib/crypto/id-number/has-id-number-json";
import { maskIdJson } from "@/lib/crypto/id-number/mask-id-json";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";

// One response with its questions as they were asked (responseQuestions): fields are those still on the form, removedFields those that are not.
// edited says what is known about edits made after the answers; leftovers names the removed questions known only by their answer key. ID number answers are returned as their stored mask, never decrypted, and any
// NRIC/FIN-shaped text in the answers (kept as imported) is masked here, so every screen, PDF and export shows S••••567A.
// idNumbersMasked says whether anything was masked, so the page can offer the audited reveal.
export async function getSubmission(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(submissionRefSchema, input);
  await requirePermission(ctx, "forms", "read");
  const scoped = getScopedDb(ctx);
  const submission = await scoped.formSubmission.findFirst({
    where: { id: data.submissionId, formId: data.formId, deletedAt: null },
  });
  if (!submission) throw new NotFoundError("Response not found");
  const [form, today, shown, proposal, files] = await Promise.all([
    scoped.form.findFirst({ where: { id: data.formId }, select: { id: true, title: true, slug: true, description: true, submissionsCount: true } }),
    loadFormQuestions(ctx, data.formId),
    loadResponseLinks(ctx, [submission]),
    scoped.proposal.findFirst({ where: { sourceKind: "FORM", sourceRef: submission.id }, select: { id: true, status: true, changes: true } }),
    listSubmissionUploads(ctx, submission.id),
  ]);
  const links = await loadLinkViews(ctx, shown.get(submission.id) ?? submission);
  const { askedQuestions, ...stored } = submission;
  const { fields, removed, leftovers, maybeReworded, wordingKept } = responseQuestions({ today, asked: askedQuestions, answers: submission.answers, fileKeys: files.map((file) => file.fieldKey) });
  const edited = wordingKept
    ? { edited: new Set<string>(), maybeEdited: maybeReworded }
    : await loadEditedQuestions(ctx, { formId: data.formId, submittedAt: submission.submittedAt, answers: asJsonRecord(submission.answers), today });
  const downloadNames = nameSubmissionFiles({
    form: { title: form?.title ?? "", slug: form?.slug ?? "" },
    fields: today,
    submission: { id: submission.id, submittedAt: submission.submittedAt, answers: maskedAnswerRecord(submission.answers) },
    files,
  });
  return {
    submission: { ...stored, answers: maskIdJson(submission.answers), metadata: maskIdJson(withoutIdNumberMatch(submission.metadata)) },
    idNumbersMasked: hasIdNumberJson(submission.answers),
    form,
    fields,
    removedFields: removed,
    leftovers,
    edited,
    // The company and contact the response shows; a name only for someone who may view that record.
    links,
    companyName: links.company.name,
    reviewState: readReviewState(submission.metadata),
    tags: readResponseTags(submission.metadata),
    proposal: proposal ? { ...proposal, changes: maskIdJson(proposal.changes) } : null,
    // File names are the download names (a question's file-name template filled in), masked like the answers.
    files: files.map((file) => ({ ...file, fileName: maskIdText(downloadNames.get(file.uploadId) ?? file.fileName) })),
  };
}
