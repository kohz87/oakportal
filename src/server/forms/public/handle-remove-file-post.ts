// Removes one kept file from a draft. The answers typed so far are saved first (a wrong one goes through the same path as a
// failed upload), then the file is removed, and the page opens with the removed notice. No draft token means nothing is removed.
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { removeDraftUpload } from "@/server/forms/remove-draft-upload";
import { saveFormDraft } from "@/server/forms/save-form-draft";
import { answersFromFormData } from "./answers-from-form-data";
import { applyAlwaysToday } from "./apply-always-today";
import { contactLinkIdFromForm } from "./contact-link-id-from-form";
import { draftIdFromForm } from "./draft-id-from-form";
import { draftTokenFromForm } from "./draft-token-from-form";
import { formPagePath } from "./form-page-path";
import type { FormPostTarget } from "./form-post-target";
import { formString } from "./form-string";
import { loadFormFields } from "./load-form-fields";
import { readPostScope } from "./pages/read-post-scope";
import { readIdStamps } from "./read-id-stamps";
import { saveDraftAfterInvalid } from "./save-draft-after-invalid";
import { scopedFieldsOf } from "./scoped-fields-of";

export async function handleRemoveFilePost(ctx: Ctx, form: FormData, target: FormPostTarget): Promise<string> {
  const uploadId = formString(form, "removeUpload");
  const token = draftTokenFromForm(form);
  if (token === null || uploadId === null) {
    return formPagePath(target.publicId, { link: formString(form, "link"), msg: "failed", page: formString(form, "page") });
  }
  const fields = await loadFormFields(ctx, target.formId);
  // On a paged form the post carries one page: only its questions are replaced, the other pages' answers stay on the draft.
  const scope = readPostScope(form, fields);
  const scoped = scopedFieldsOf(scope, fields);
  const onlyKeys = scope.kind === "page" ? scope.keys : undefined;
  const page = scope.kind === "page" ? scope.pageKey : null;
  const answers = applyAlwaysToday(scoped, answersFromFormData(form, scoped), singaporeDayKey(new Date()));
  const contactLinkId = await contactLinkIdFromForm(form, target);
  // The file goes first, so a half-typed answer elsewhere on the page cannot leave it kept.
  const draftId = await draftIdFromForm(form, target);
  const removed = draftId === null ? false : await removeDraftUpload(ctx, { formId: target.formId, draftId, uploadId });
  let saved;
  try {
    saved = await saveFormDraft(ctx, { formId: target.formId, draftToken: token, contactLinkId, answers, onlyKeys, recovery: true, idStamps: readIdStamps(form) });
  } catch (err) {
    if (err instanceof ValidationError) {
      return saveDraftAfterInvalid(ctx, form, target, { answers, fields, uploads: [], contactLinkId, onlyKeys, notice: "saved-invalid" });
    }
    throw err;
  }
  return formPagePath(target.publicId, { draft: saved.token, link: formString(form, "link"), msg: removed ? "removed" : "failed", page });
}
