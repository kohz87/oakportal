import type { Ctx } from "@/lib/ctx/types";
import { completeStagesLinkedTo } from "@/server/tasks/stages/complete-stages-linked-to";
import { NotFoundError } from "@/lib/errors";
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
import { loadDraftUploads } from "./load-draft-uploads";
import { loadFormDraft } from "./load-form-draft";
import { loadFormFields } from "./load-form-fields";
import { mergeStoredIdAnswers } from "./merge-stored-id-answers";

export interface SubmitPublicFormInput {
  formId: string;
  answers: Record<string, unknown>;
  uploads: AttachedUpload[];
  draftId: string | null;
  contactLinkId: string | null;
  // One-time token of the page the post came from; a repeat of the same post is answered with the first response.
  submitToken?: string | null;
}

// Finishes a public response. The answers are checked first, with a stand-in for each attached file, so a response that
// cannot be accepted stores nothing. Then the files attached to the post are stored; the draft's files and any new ones
// become the file answers. If the submission fails after that, the files stored here are removed again.
// Validation, the submission and the intake proposal are all in submitFormAnswers.
export async function submitPublicForm(ctx: Ctx, input: SubmitPublicFormInput): Promise<{ submissionId: string }> {
  if (input.submitToken) {
    // A double tap: the first post already stored the response (and removed the draft), so answer as that one did.
    const id = submissionIdForToken(ctx.workspaceId, input.formId, input.submitToken);
    const earlier = await getScopedDb(ctx).formSubmission.findFirst({ where: { id }, select: { id: true } });
    if (earlier) return { submissionId: id };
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
    // A new file for a question replaces the one kept on the draft (removed after the response is stored).
    const replaced = new Set(input.uploads.map((upload) => upload.fieldKey));
    for (const upload of draftUploads) {
      if (replaced.has(upload.fieldKey)) {
        replacedUploads.push({ uploadId: upload.uploadId, fileId: upload.fileId });
        continue;
      }
      fileIds.set(upload.fieldKey, [...(fileIds.get(upload.fieldKey) ?? []), upload.fileId]);
    }
  }
  const merged = mergeStoredIdAnswers(fields, input.answers, stored);
  // The post never carries a read-only answer, so a prefilled one comes from the draft.
  for (const field of fields) {
    if (!field.isReadOnly || field.type === "FILE_UPLOAD" || merged[field.key] !== undefined) continue;
    const value = stored?.[field.key];
    if (typeof value === "string" || Array.isArray(value)) merged[field.key] = value;
  }
  const answerFields = toAnswerFields((await loadPublishedForm(ctx, input.formId)).fields);
  const stand: Record<string, unknown> = { ...merged };
  for (const [fieldKey, ids] of fileIds) stand[fieldKey] = ids;
  for (const upload of input.uploads) stand[upload.fieldKey] = [...(Array.isArray(stand[upload.fieldKey]) ? (stand[upload.fieldKey] as string[]) : []), "pending-upload"];
  validateFormAnswers(answerFields, stand);
  // A file for a question that is hidden is not part of the response: not stored, and a draft one is removed afterwards.
  const { hidden } = pruneHiddenAnswers(answerFields, stand);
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
      return { submissionId: result.submissionId };
    }
    // The link submitFormAnswers actually used up: the one on the post, or the one a resumed draft was started from.
    if (result.linkId) await completeStagesLinkedTo(ctx.workspaceId, "FORM_REQUEST", result.linkId, "Form response");
    for (const old of replacedUploads) await discardFormUpload(ctx, old);
    return { submissionId: result.submissionId };
  } catch (err) {
    for (const upload of kept) await discardFormUpload(ctx, upload);
    throw err;
  }
}
