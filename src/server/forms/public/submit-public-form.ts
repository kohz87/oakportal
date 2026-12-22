import type { Ctx } from "@/lib/ctx/types";
import { completeStagesLinkedTo } from "@/server/tasks/stages/complete-stages-linked-to";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { discardFormUpload } from "@/server/forms/discard-form-upload";
import { loadPublishedForm } from "@/server/forms/load-published-form";
import { storeFormUpload, type StoreFormUploadResult } from "@/server/forms/store-form-upload";
import { submitFormAnswers } from "@/server/forms/submit-form-answers";
import { getScopedDb } from "@/lib/db/scoped";
import { submissionIdForToken } from "@/server/forms/submission-id-for-token";
import { toAnswerFields } from "@/server/forms/to-answer-fields";
import { validateFormAnswers } from "@/server/forms/validate-form-answers";
import { pruneHiddenAnswers } from "@/server/forms/rules/prune-hidden-answers";
import type { AttachedUpload } from "./read-attached-uploads";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { applyUnpostedDefaults } from "./apply-unposted-defaults";
import { uploadLimits } from "./upload-limits";
import { loadDraftUploads } from "./load-draft-uploads";
import { loadFormDraft } from "./load-form-draft";
import { loadFormFields } from "./load-form-fields";
import { staleIdSections } from "@/server/forms/repeat/stale-id-sections";
import { mergeStoredEntryIds } from "./merge-stored-entry-ids";
import { mergeStoredIdAnswers } from "./merge-stored-id-answers";
import { FormStoppedError } from "./form-stopped-error";
import { NameCheckHoldError } from "@/server/forms/name-check/name-check-hold-error";
import { findActiveStops } from "./pages/find-active-stops";
import { hiddenForStops } from "./pages/hidden-for-stops";

export interface SubmitPublicFormInput {
  formId: string;
  answers: Record<string, unknown>;
  uploads: AttachedUpload[];
  draftId: string | null;
  contactLinkId: string | null;
  // One-time token of the page the post came from; a repeat of the same post is answered with the first response.
  submitToken?: string | null;
  // The stamps of saved ID numbers the page was drawn with (see idStamp); a section whose stamp no longer matches does not take saved IDs.
  idStamps?: Record<string, string>;
  // Asked once the answers have passed, before anything is stored: true stops the submit with NameCheckHoldError.
  holdBeforeStore?: (checked: { answers: Record<string, unknown>; hidden: ReadonlySet<string> }) => Promise<boolean>;
}

// Finishes a public response. The answers are checked first, with a stand-in for each attached file, so a response that
// cannot be accepted stores nothing. Then the files attached to the post are stored; the draft's files and any new ones
// become the file answers. If the submission fails after that, the files stored here are removed again.
// Validation, the submission and the intake proposal are all in submitFormAnswers. created is false when this post was a repeat of an earlier one.
export async function submitPublicForm(ctx: Ctx, input: SubmitPublicFormInput): Promise<{ submissionId: string; created: boolean }> {
  if (input.submitToken) {
    // A double tap: the first post already stored the response (and removed the draft), so answer as that one did.
    const id = submissionIdForToken(ctx.workspaceId, input.formId, input.submitToken);
    const earlier = await getScopedDb(ctx).formSubmission.findFirst({ where: { id }, select: { id: true } });
    if (earlier) return { submissionId: id, created: false };
  }
  const fields = await loadFormFields(ctx, input.formId);
  let stored: Record<string, unknown> | null = null;
  const fileIds = new Map<string, string[]>();
  // Draft files that the posted files replace: removed only once the response is stored.
  const replacedUploads: { uploadId: string; fileId: string }[] = [];
  const draftUploads = input.draftId === null ? [] : await loadDraftUploads(ctx, input.draftId);
  if (input.draftId !== null) {
    const draft = await loadFormDraft(ctx, input.draftId, input.formId);
    if (draft === null) throw new NotFoundError("This saved draft has expired or was removed.");
    stored = draft.answers;
    // A new file for a question replaces the one kept on the draft (removed after the response is stored), unless the question
    // takes several files: then the draft's files and the new ones are all kept.
    const several = new Set(fields.filter((field) => uploadLimits(field.validation).multiple).map((field) => field.key));
    const replaced = new Set(input.uploads.map((upload) => upload.fieldKey).filter((key) => !several.has(key)));
    for (const upload of draftUploads) {
      if (replaced.has(upload.fieldKey)) {
        replacedUploads.push({ uploadId: upload.uploadId, fileId: upload.fileId });
        continue;
      }
      fileIds.set(upload.fieldKey, [...(fileIds.get(upload.fieldKey) ?? []), upload.fileId]);
    }
  }
  // A page drawn from an older draft must not pair a saved ID with another person: the response is refused so the IDs are asked again.
  if (stored !== null && staleIdSections(fields, stored, input.idStamps).length > 0) {
    throw new ValidationError("Some saved ID numbers no longer match the people on this page. Enter them again.");
  }
  const merged = mergeStoredEntryIds(fields, mergeStoredIdAnswers(fields, input.answers, stored), stored);
  // The post never carries a read-only answer, so a prefilled one comes from the draft.
  for (const field of fields) {
    if (!field.isReadOnly || field.type === "FILE_UPLOAD" || merged[field.key] !== undefined) continue;
    const value = stored?.[field.key];
    if (typeof value === "string" || Array.isArray(value)) merged[field.key] = value;
  }
  // Then a hidden or read-only question that still has no answer gets its default (a prefilled answer is never replaced).
  Object.assign(merged, applyUnpostedDefaults(fields, merged, singaporeDayKey(new Date())));
  const answerFields = toAnswerFields((await loadPublishedForm(ctx, input.formId)).fields);
  const stand: Record<string, unknown> = { ...merged };
  for (const [fieldKey, ids] of fileIds) stand[fieldKey] = ids;
  for (const upload of input.uploads) stand[upload.fieldKey] = [...(Array.isArray(stand[upload.fieldKey]) ? (stand[upload.fieldKey] as string[]) : []), "pending-upload"];
  // An info block that stops progress and is showing refuses the response before anything else is checked (as in Oakcloud).
  const { hidden, answers: shownAnswers } = pruneHiddenAnswers(answerFields, stand);
  const stops = findActiveStops(fields, hiddenForStops(answerFields, shownAnswers, hidden));
  if (stops.length > 0) throw new FormStoppedError(stops.map((stop) => stop.key));
  validateFormAnswers(answerFields, stand);
  if (input.holdBeforeStore && (await input.holdBeforeStore({ answers: merged, hidden }))) throw new NameCheckHoldError();
  // A file for a question that is hidden is not part of the response: not stored, and a draft one is removed afterwards.
  for (const upload of draftUploads) {
    if (hidden.has(upload.fieldKey) && fileIds.has(upload.fieldKey)) replacedUploads.push({ uploadId: upload.uploadId, fileId: upload.fileId });
  }
  for (const key of hidden) fileIds.delete(key);

  const kept: StoreFormUploadResult[] = [];
  try {
    for (const upload of input.uploads.filter((candidate) => !hidden.has(candidate.fieldKey))) {
      const result = await storeFormUpload(ctx, { formId: input.formId, fieldKey: upload.fieldKey, draftId: input.draftId, file: upload.file, keepEarlier: true });
      kept.push(result);
      fileIds.set(upload.fieldKey, [...(fileIds.get(upload.fieldKey) ?? []), result.fileId]);
    }
    const answers: Record<string, unknown> = { ...merged };
    for (const [fieldKey, ids] of fileIds) answers[fieldKey] = ids;
    const result = await submitFormAnswers(ctx, {
      formId: input.formId,
      answers,
      draftId: input.draftId,
      contactLinkId: input.contactLinkId,
      submitToken: input.submitToken ?? null,
    });
    if (result.duplicate) {
      // A parallel post of the same page got there first: this one's files are not part of any response.
      for (const upload of kept) await discardFormUpload(ctx, upload);
      return { submissionId: result.submissionId, created: false };
    }
    // The link submitFormAnswers actually used up: the one on the post, or the one a resumed draft was started from.
    if (result.linkId) await completeStagesLinkedTo(ctx.workspaceId, "FORM_REQUEST", result.linkId, "Form response");
    for (const old of replacedUploads) await discardFormUpload(ctx, old);
    return { submissionId: result.submissionId, created: true };
  } catch (err) {
    for (const upload of kept) await discardFormUpload(ctx, upload);
    throw err;
  }
}
