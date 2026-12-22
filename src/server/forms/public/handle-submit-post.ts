import type { Ctx } from "@/lib/ctx/types";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { applyAlwaysToday } from "./apply-always-today";
import { ValidationError } from "@/lib/errors";
import { answersFromFormData } from "./answers-from-form-data";
import { contactLinkIdFromForm } from "./contact-link-id-from-form";
import { draftIdFromForm } from "./draft-id-from-form";
import { draftTokenFromForm } from "./draft-token-from-form";
import { formString } from "./form-string";
import { formPagePath } from "./form-page-path";
import { FormStoppedError } from "./form-stopped-error";
import type { FormPostTarget } from "./form-post-target";
import { loadFormDraft } from "./load-form-draft";
import { loadFormFields } from "./load-form-fields";
import { mergePageAnswers } from "./pages/merge-page-answers";
import { readPostScope } from "./pages/read-post-scope";
import { keptFileCounts } from "./kept-file-counts";
import { readAttachedUploads } from "./read-attached-uploads";
import { handleStepPost } from "./handle-step-post";
import { hasLaterPage } from "./has-later-page";
import { hasSubmissionForToken } from "./has-submission-for-token";
import { loadDraftUploads } from "./load-draft-uploads";
import { readIdStamps } from "./read-id-stamps";
import { saveDraftAfterInvalid } from "./save-draft-after-invalid";
import { scopedFieldsOf } from "./scoped-fields-of";
import { submitTokenFromForm } from "./submit-token-from-form";
import { submitWithNameCheck } from "@/server/forms/name-check/submit-with-name-check";
import { notifyStaffOfResponse } from "@/server/forms/notify/notify-staff-of-response";
import { makeReceiptToken } from "./receipt/make-receipt-token";
import { runAfterResponse } from "@/lib/http/run-after-response";

// Submit: stores the response through the one submit path, then the page shows the thank-you state. Answers that fail
// validation are kept on a draft and the page opens again with them filled in. On a paged form the post carries only the
// last page (or nothing, from the review step): every other page's answers come from the draft.
export async function handleSubmitPost(ctx: Ctx, form: FormData, target: FormPostTarget): Promise<string> {
  const fields = await loadFormFields(ctx, target.formId);
  const scope = readPostScope(form, fields);
  const scoped = scopedFieldsOf(scope, fields);
  const posted = applyAlwaysToday(scoped, answersFromFormData(form, scoped), singaporeDayKey(new Date()));
  const draftId = await draftIdFromForm(form, target);
  const stored = scope.kind === "all" || draftId === null ? null : ((await loadFormDraft(ctx, draftId, target.formId))?.answers ?? null);
  // A date that is always today is today when it is sent, on whichever page it was saved: the merged answers are refreshed, not only this page's.
  const merged = scope.kind === "all" ? posted : mergePageAnswers(scope.kind === "page" ? scope.keys : [], posted, stored);
  const answers = applyAlwaysToday(fields, merged, singaporeDayKey(new Date()));
  // A review post, or a page post that named a draft, stands on that draft: with the draft gone (sent already from another tab,
  // or expired) nothing is stored. A page post that never had a draft (a form that opened with one visible page) carries on
  // with its own answers. A repeat of a response that is already stored is answered further down, as before.
  const repeated = scope.kind !== "all" && (await hasSubmissionForToken(ctx, target.formId, submitTokenFromForm(form)));
  const namedDraft = draftTokenFromForm(form) !== null;
  if (scope.kind !== "all" && stored === null && !repeated && (scope.kind === "review" || namedDraft)) {
    return formPagePath(target.publicId, { link: formString(form, "link"), msg: "draft-expired" });
  }
  const { uploads, rejected } = await readAttachedUploads(form, scoped, null, await keptFileCounts(ctx, form, target));
  // The main button was chosen when the page opened; an answer given on it can have made a later page appear. Go on to that page.
  if (scope.kind === "page" && !repeated) {
    const fileKeys = [...(draftId ? await loadDraftUploads(ctx, draftId) : []).map((upload) => upload.fieldKey), ...uploads.map((upload) => upload.fieldKey)];
    if (hasLaterPage(fields, answers, fileKeys, scope.pageKey)) return handleStepPost(ctx, form, target);
  }
  const contactLinkId = await contactLinkIdFromForm(form, target);
  const onlyKeys = scope.kind === "page" ? scope.keys : scope.kind === "review" ? [] : undefined;
  const keep = { answers: posted, fields, uploads, contactLinkId, onlyKeys, notice: "invalid" as const };
  // A file that failed its check blocks the submit, but the answers are kept.
  if (rejected.length > 0) return saveDraftAfterInvalid(ctx, form, target, { ...keep, rejectedKeys: rejected });
  let result: { submissionId: string; created: boolean };
  try {
    const sent = await submitWithNameCheck(ctx, form, target, {
      formId: target.formId,
      answers,
      uploads,
      draftId,
      contactLinkId,
      submitToken: submitTokenFromForm(form),
      idStamps: readIdStamps(form),
    }, keep);
    if ("path" in sent) return sent.path;
    result = sent.result;
  } catch (err) {
    if (err instanceof FormStoppedError) return saveDraftAfterInvalid(ctx, form, target, { ...keep, notice: "stopped" });
    if (err instanceof ValidationError) return saveDraftAfterInvalid(ctx, form, target, keep);
    throw err;
  }
  // The staff email goes after the response is stored, never to the respondent, and a failure of it never reaches the respondent.
  if (result.created) {
    await runAfterResponse(() => notifyStaffOfResponse({ workspaceId: target.workspaceId, formId: target.formId, submissionId: result.submissionId }));
  }
  const receipt = makeReceiptToken({ formId: target.formId, submissionId: result.submissionId, scope: "page", nowMs: Date.now() });
  return formPagePath(target.publicId, { done: true, receipt });
}
