import type { Ctx } from "@/lib/ctx/types";
import { completeStagesLinkedTo } from "@/server/tasks/stages/complete-stages-linked-to";
import { NotFoundError } from "@/lib/errors";
import { discardFormUpload } from "@/server/forms/discard-form-upload";
import { loadPublishedForm } from "@/server/forms/load-published-form";
import { storeFormUpload, type StoreFormUploadResult } from "@/server/forms/store-form-upload";
import { submitFormAnswers } from "@/server/forms/submit-form-answers";
import { toAnswerFields } from "@/server/forms/to-answer-fields";
import { validateFormAnswers } from "@/server/forms/validate-form-answers";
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
}

// Finishes a public response. The answers are checked first, with a stand-in for each attached file, so a response that
// cannot be accepted stores nothing. Then the files attached to the post are stored; the draft's files and any new ones
// become the file answers. If the submission fails after that, the files stored here are removed again.
// Validation, the submission and the intake proposal are all in submitFormAnswers.
export async function submitPublicForm(ctx: Ctx, input: SubmitPublicFormInput): Promise<{ submissionId: string }> {
  const fields = await loadFormFields(ctx, input.formId);
  let stored: Record<string, unknown> | null = null;
  const fileIds = new Map<string, string[]>();
  if (input.draftId !== null) {
    const draft = await loadFormDraft(ctx, input.draftId, input.formId);
    if (draft === null) throw new NotFoundError("This saved draft has expired or was removed.");
    stored = draft.answers;
    for (const upload of await loadDraftUploads(ctx, input.draftId)) {
      fileIds.set(upload.fieldKey, [...(fileIds.get(upload.fieldKey) ?? []), upload.fileId]);
    }
  }
  const merged = mergeStoredIdAnswers(fields, input.answers, stored);
  const answerFields = toAnswerFields((await loadPublishedForm(ctx, input.formId)).fields);
  const stand: Record<string, unknown> = { ...merged };
  for (const [fieldKey, ids] of fileIds) stand[fieldKey] = ids;
  for (const upload of input.uploads) stand[upload.fieldKey] = [...(Array.isArray(stand[upload.fieldKey]) ? (stand[upload.fieldKey] as string[]) : []), "pending-upload"];
  validateFormAnswers(answerFields, stand);

  const kept: StoreFormUploadResult[] = [];
  try {
    for (const upload of input.uploads) {
      const result = await storeFormUpload(ctx, { formId: input.formId, fieldKey: upload.fieldKey, draftId: input.draftId, file: upload.file });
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
    });
    // The link submitFormAnswers actually used up: the one on the post, or the one a resumed draft was started from.
    if (result.linkId) await completeStagesLinkedTo(ctx.workspaceId, "FORM_REQUEST", result.linkId, "Form response");
    return { submissionId: result.submissionId };
  } catch (err) {
    for (const upload of kept) await discardFormUpload(ctx, upload);
    throw err;
  }
}
