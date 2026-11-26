import type { Ctx } from "@/lib/ctx/types";
import { answersFromFormData } from "./answers-from-form-data";
import { contactLinkIdFromForm } from "./contact-link-id-from-form";
import { formString } from "./form-string";
import { draftTokenFromForm } from "./draft-token-from-form";
import { formPagePath } from "./form-page-path";
import type { FormPostTarget } from "./form-post-target";
import { loadFormFields } from "./load-form-fields";
import { readAttachedUploads } from "./read-attached-uploads";
import { saveFormDraft } from "@/server/forms/save-form-draft";
import { storeFormUpload } from "@/server/forms/store-form-upload";

// Save and continue later: keeps the answers and any attached files on the draft, then shows the page with the link.
export async function handleSaveDraftPost(ctx: Ctx, form: FormData, target: FormPostTarget): Promise<string> {
  const fields = await loadFormFields(ctx, target.formId);
  const contactLinkId = await contactLinkIdFromForm(form, target);
  const saved = await saveFormDraft(ctx, {
    formId: target.formId,
    draftToken: draftTokenFromForm(form),
    contactLinkId,
    answers: answersFromFormData(form, fields),
  });
  for (const upload of await readAttachedUploads(form, fields, null)) {
    await storeFormUpload(ctx, { formId: target.formId, fieldKey: upload.fieldKey, draftId: saved.draftId, file: upload.file });
  }
  return formPagePath(target.publicId, { draft: saved.token, link: formString(form, "link"), msg: "saved" });
}
