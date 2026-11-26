import type { Ctx } from "@/lib/ctx/types";
import { answersFromFormData } from "./answers-from-form-data";
import { contactLinkIdFromForm } from "./contact-link-id-from-form";
import { draftIdFromForm } from "./draft-id-from-form";
import { formPagePath } from "./form-page-path";
import type { FormPostTarget } from "./form-post-target";
import { loadFormFields } from "./load-form-fields";
import { readAttachedUploads } from "./read-attached-uploads";
import { submitPublicForm } from "./submit-public-form";

// Submit: stores the response through the one submit path, then the page shows the thank-you state.
export async function handleSubmitPost(ctx: Ctx, form: FormData, target: FormPostTarget): Promise<string> {
  const fields = await loadFormFields(ctx, target.formId);
  await submitPublicForm(ctx, {
    formId: target.formId,
    answers: answersFromFormData(form, fields),
    uploads: await readAttachedUploads(form, fields, null),
    draftId: await draftIdFromForm(form, target),
    contactLinkId: await contactLinkIdFromForm(form, target),
  });
  return formPagePath(target.publicId, { done: true });
}
