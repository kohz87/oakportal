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
import { saveFormDraft } from "@/server/forms/save-form-draft";
import { storeFormUpload } from "@/server/forms/store-form-upload";

// One file answer, posted from its own button (the button carries the question key). The answers typed so far are saved too.
export async function handleUploadPost(ctx: Ctx, form: FormData, target: FormPostTarget): Promise<string> {
  const fieldKey = formString(form, "fieldKey");
  if (fieldKey === null) throw new ValidationError("Choose a question to upload for.", {});
  const fields = await loadFormFields(ctx, target.formId);
  const uploads = await readAttachedUploads(form, fields, fieldKey);
  if (uploads.length === 0) throw new ValidationError("Choose a file to upload.", { file: ["Choose a file to upload."] });
  const saved = await saveFormDraft(ctx, {
    formId: target.formId,
    draftToken: draftTokenFromForm(form),
    contactLinkId: await contactLinkIdFromForm(form, target),
    answers: answersFromFormData(form, fields),
  });
  for (const upload of uploads) {
    await storeFormUpload(ctx, { formId: target.formId, fieldKey: upload.fieldKey, draftId: saved.draftId, file: upload.file });
  }
  return formPagePath(target.publicId, { draft: saved.token, link: formString(form, "link"), msg: "uploaded" });
}
