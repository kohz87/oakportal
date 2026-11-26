import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { storeFormUpload } from "@/server/forms/store-form-upload";
import { submitFormAnswers } from "@/server/forms/submit-form-answers";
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

// Finishes a public response. Files attached to the post are stored first; the draft's files and any new ones become the
// file answers. Validation, the submission and the intake proposal are all in submitFormAnswers.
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
  for (const upload of input.uploads) {
    const kept = await storeFormUpload(ctx, {
      formId: input.formId,
      fieldKey: upload.fieldKey,
      draftId: input.draftId,
      file: upload.file,
    });
    fileIds.set(upload.fieldKey, [...(fileIds.get(upload.fieldKey) ?? []), kept.fileId]);
  }
  const answers: Record<string, unknown> = mergeStoredIdAnswers(fields, input.answers, stored);
  for (const [fieldKey, ids] of fileIds) answers[fieldKey] = ids;
  const result = await submitFormAnswers(ctx, {
    formId: input.formId,
    answers,
    draftId: input.draftId,
    contactLinkId: input.contactLinkId,
  });
  return { submissionId: result.submissionId };
}
