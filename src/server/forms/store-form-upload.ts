import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { newId } from "@/lib/ids/new-id";
import type { UploadFile } from "@/lib/uploads/upload-file";
import { storeFile } from "@/lib/storage/store-file";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { assertCanSubmitForm } from "./assert-can-submit-form";
import { discardFormUpload } from "./discard-form-upload";
import { loadPublishedForm } from "./load-published-form";

export interface StoreFormUploadResult {
  uploadId: string;
  fileId: string;
  name: string;
}

// Keeps one file answered to a FILE_UPLOAD question. Bytes go through storage; the FormUpload row ties the file to the
// form, the question and (when saving a draft) the draft. The caller has already checked the file's real type and size.
export async function storeFormUpload(
  ctx: Ctx,
  input: { formId: string; fieldKey: string; draftId: string | null; file: UploadFile; keepEarlier?: boolean },
): Promise<StoreFormUploadResult> {
  await assertCanSubmitForm(ctx, input.formId);
  const form = await loadPublishedForm(ctx, input.formId);
  const field = form.fields.find((candidate) => candidate.key === input.fieldKey);
  if (!field) throw new NotFoundError("Question not found");
  if (field.type !== "FILE_UPLOAD") throw new ValidationError("This question does not take files.", { [input.fieldKey]: ["Not a file question."] });
  const scoped = getScopedDb(ctx);
  if (input.draftId) {
    const draft = await scoped.formDraft.findFirst({ where: { id: input.draftId, formId: form.id }, select: { id: true } });
    if (!draft) throw new NotFoundError("This saved draft has expired or was removed.");
  }
  const stored = await storeFile(ctx, { name: input.file.name, mimeType: input.file.type, bytes: input.file.bytes });
  const uploadId = newId();
  await scoped.formUpload.create({
    data: {
      id: uploadId,
      workspaceId: ctx.workspaceId,
      formId: form.id,
      draftId: input.draftId,
      fieldKey: input.fieldKey,
      fileId: stored.id,
    },
  });
  // One file per question on a draft: a new upload replaces the earlier one, so the page, the answers and the firm agree.
  // A question that takes several files keeps them all. keepEarlier: a submit in progress keeps the old file until the
  // response is stored (the caller removes it then).
  if (input.draftId && !input.keepEarlier && !readFieldValidation(field.validation).allowMultipleFiles) {
    const earlier = await scoped.formUpload.findMany({
      where: { draftId: input.draftId, fieldKey: input.fieldKey, submissionId: null, id: { not: uploadId } },
      select: { id: true, fileId: true },
    });
    for (const old of earlier) await discardFormUpload(ctx, { uploadId: old.id, fileId: old.fileId });
  }
  return { uploadId, fileId: stored.id, name: stored.name };
}
