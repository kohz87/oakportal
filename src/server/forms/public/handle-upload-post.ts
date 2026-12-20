import type { Ctx } from "@/lib/ctx/types";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { applyAlwaysToday } from "./apply-always-today";
import { ValidationError } from "@/lib/errors";
import { answersFromFormData } from "./answers-from-form-data";
import { contactLinkIdFromForm } from "./contact-link-id-from-form";
import { draftTokenFromForm } from "./draft-token-from-form";
import { formPagePath } from "./form-page-path";
import { formString } from "./form-string";
import type { FormPostTarget } from "./form-post-target";
import { loadFormFields } from "./load-form-fields";
import { readPostScope } from "./pages/read-post-scope";
import { keptFileCounts } from "./kept-file-counts";
import { readAttachedUploads } from "./read-attached-uploads";
import { readIdStamps } from "./read-id-stamps";
import { scopedFieldsOf } from "./scoped-fields-of";
import { saveDraftAfterInvalid } from "./save-draft-after-invalid";
import { saveFormDraft } from "@/server/forms/save-form-draft";
import { storeFormUpload } from "@/server/forms/store-form-upload";

// One file answer, posted from its own button (the button carries the question key). The answers typed so far are saved too.
export async function handleUploadPost(ctx: Ctx, form: FormData, target: FormPostTarget): Promise<string> {
  const fieldKey = formString(form, "fieldKey");
  if (fieldKey === null) throw new ValidationError("Choose a question to upload for.", {});
  const fields = await loadFormFields(ctx, target.formId);
  // On a paged form the post carries one page: only its questions are replaced, the other pages' answers stay on the draft.
  const scope = readPostScope(form, fields);
  const scoped = scopedFieldsOf(scope, fields);
  const onlyKeys = scope.kind === "page" ? scope.keys : undefined;
  const page = scope.kind === "page" ? scope.pageKey : null;
  const { uploads, rejected } = await readAttachedUploads(form, scoped, fieldKey, await keptFileCounts(ctx, form, target));
  if (uploads.length === 0 && rejected.length === 0) throw new ValidationError("Choose a file to upload.", { file: ["Choose a file to upload."] });
  const answers = applyAlwaysToday(scoped, answersFromFormData(form, scoped), singaporeDayKey(new Date()));
  const contactLinkId = await contactLinkIdFromForm(form, target);
  // A file that failed its check must not lose the typed answers: save them and mark the question.
  if (rejected.length > 0) return saveDraftAfterInvalid(ctx, form, target, { answers, fields, uploads, contactLinkId, onlyKeys, notice: "saved-invalid", rejectedKeys: rejected });
  let saved;
  try {
    saved = await saveFormDraft(ctx, { formId: target.formId, draftToken: draftTokenFromForm(form), contactLinkId, answers, onlyKeys, recovery: true, fileKeys: uploads.map((upload) => upload.fieldKey), idStamps: readIdStamps(form) });
  } catch (err) {
    // A wrong answer must not lose the valid ones or the file: same path as a failed submit.
    if (err instanceof ValidationError) return saveDraftAfterInvalid(ctx, form, target, { answers, fields, uploads, contactLinkId, onlyKeys, notice: "uploaded-invalid" });
    throw err;
  }
  for (const upload of uploads) {
    await storeFormUpload(ctx, { formId: target.formId, fieldKey: upload.fieldKey, draftId: saved.draftId, file: upload.file });
  }
  return formPagePath(target.publicId, { draft: saved.token, link: formString(form, "link"), msg: "uploaded", page });
}
