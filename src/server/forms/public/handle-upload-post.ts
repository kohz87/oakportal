import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { answersFromFormData } from "./answers-from-form-data";
import { contactLinkIdFromForm } from "./contact-link-id-from-form";
import { draftTokenFromForm } from "./draft-token-from-form";
import { formPagePath } from "./form-page-path";
import { formString } from "./form-string";
import type { FormPostTarget } from "./form-post-target";
import { loadFormFields } from "./load-form-fields";
import { readAttachedUploads } from "./read-attached-uploads";
import { saveDraftAfterInvalid } from "./save-draft-after-invalid";
import { saveFormDraft } from "@/server/forms/save-form-draft";
import { storeFormUpload } from "@/server/forms/store-form-upload";

// One file answer, posted from its own button (the button carries the question key). The answers typed so far are saved too.
export async function handleUploadPost(ctx: Ctx, form: FormData, target: FormPostTarget): Promise<string> {
  const fieldKey = formString(form, "fieldKey");
  if (fieldKey === null) throw new ValidationError("Choose a question to upload for.", {});
  const fields = await loadFormFields(ctx, target.formId);
  const { uploads, rejected } = await readAttachedUploads(form, fields, fieldKey);
  if (uploads.length === 0 && rejected.length === 0) throw new ValidationError("Choose a file to upload.", { file: ["Choose a file to upload."] });
  const answers = answersFromFormData(form, fields);
  const contactLinkId = await contactLinkIdFromForm(form, target);
  // A file that failed its check must not lose the typed answers: save them and mark the question.
  if (rejected.length > 0) return saveDraftAfterInvalid(ctx, form, target, { answers, fields, uploads, contactLinkId, notice: "saved-invalid", rejectedKeys: rejected });
  let saved;
  try {
    saved = await saveFormDraft(ctx, { formId: target.formId, draftToken: draftTokenFromForm(form), contactLinkId, answers, recovery: true, fileKeys: uploads.map((upload) => upload.fieldKey) });
  } catch (err) {
    // A wrong answer must not lose the valid ones or the file: same path as a failed submit.
    if (err instanceof ValidationError) return saveDraftAfterInvalid(ctx, form, target, { answers, fields, uploads, contactLinkId, notice: "uploaded-invalid" });
    throw err;
  }
  for (const upload of uploads) {
    await storeFormUpload(ctx, { formId: target.formId, fieldKey: upload.fieldKey, draftId: saved.draftId, file: upload.file });
  }
  return formPagePath(target.publicId, { draft: saved.token, link: formString(form, "link"), msg: "uploaded" });
}
