import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { answersFromFormData } from "./answers-from-form-data";
import { contactLinkIdFromForm } from "./contact-link-id-from-form";
import { draftIdFromForm } from "./draft-id-from-form";
import { formPagePath } from "./form-page-path";
import type { FormPostTarget } from "./form-post-target";
import { loadFormFields } from "./load-form-fields";
import { readAttachedUploads } from "./read-attached-uploads";
import { saveDraftAfterInvalid } from "./save-draft-after-invalid";
import { submitTokenFromForm } from "./submit-token-from-form";
import { submitPublicForm } from "./submit-public-form";

// Submit: stores the response through the one submit path, then the page shows the thank-you state. Answers that fail
// validation are kept on a draft and the page opens again with them filled in.
export async function handleSubmitPost(ctx: Ctx, form: FormData, target: FormPostTarget): Promise<string> {
  const fields = await loadFormFields(ctx, target.formId);
  const answers = answersFromFormData(form, fields);
  const { uploads, rejected } = await readAttachedUploads(form, fields, null);
  const contactLinkId = await contactLinkIdFromForm(form, target);
  // A file that failed its check blocks the submit, but the answers are kept.
  if (rejected.length > 0) return saveDraftAfterInvalid(ctx, form, target, { answers, fields, uploads, contactLinkId, notice: "invalid", rejectedKeys: rejected });
  try {
    await submitPublicForm(ctx, {
      formId: target.formId,
      answers,
      uploads,
      draftId: await draftIdFromForm(form, target),
      contactLinkId,
      submitToken: submitTokenFromForm(form),
    });
  } catch (err) {
    if (err instanceof ValidationError) return saveDraftAfterInvalid(ctx, form, target, { answers, fields, uploads, contactLinkId, notice: "invalid" });
    throw err;
  }
  return formPagePath(target.publicId, { done: true });
}
