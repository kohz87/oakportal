import type { Ctx } from "@/lib/ctx/types";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { ValidationError } from "@/lib/errors";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import { saveFormDraft } from "@/server/forms/save-form-draft";
import { storeFormUpload } from "@/server/forms/store-form-upload";
import { answersFromFormData } from "./answers-from-form-data";
import { applyAlwaysToday } from "./apply-always-today";
import { applyEntriesChange } from "./apply-entries-change";
import { contactLinkIdFromForm } from "./contact-link-id-from-form";
import { draftTokenFromForm } from "./draft-token-from-form";
import { formPagePath } from "./form-page-path";
import { formString } from "./form-string";
import type { FormPostTarget } from "./form-post-target";
import { loadFormFields } from "./load-form-fields";
import { keptFileCounts } from "./kept-file-counts";
import { readAttachedUploads } from "./read-attached-uploads";
import { readIdStamps } from "./read-id-stamps";
import { readEntriesChange } from "./read-entries-change";
import { repeatAnchorId } from "./repeat-anchor-id";
import { readPostScope } from "./pages/read-post-scope";
import { saveDraftAfterInvalid } from "./save-draft-after-invalid";
import { scopedFieldsOf } from "./scoped-fields-of";

// Add an entry or remove one, from the button the person pressed. The page is posted in full (no script needed), so the
// answers are kept and the page comes back at the section. Nothing here sends mail or builds a PDF.
// On a paged form the post carries one page: only its questions are replaced, the other pages' answers stay on the draft.
export async function handleEntriesPost(ctx: Ctx, form: FormData, target: FormPostTarget): Promise<string> {
  const fields = await loadFormFields(ctx, target.formId);
  const change = readEntriesChange(formString(form, "entry") ?? "");
  const draftToken = draftTokenFromForm(form);
  const link = formString(form, "link");
  const scope = readPostScope(form, fields);
  const scoped = scopedFieldsOf(scope, fields);
  const onlyKeys = scope.kind === "page" ? scope.keys : undefined;
  const page = scope.kind === "page" ? scope.pageKey : null;
  if (!change) return formPagePath(target.publicId, { draft: draftToken, link, page });

  const sections = readRepeatSections(scoped);
  const changed = applyEntriesChange(answersFromFormData(form, scoped), sections, change, scoped);
  // A date that is always today is today in every entry, a new one included.
  const result = { ...changed, answers: applyAlwaysToday(scoped, changed.answers, singaporeDayKey(new Date())) };
  // A change that no longer fits (a stale page, the most already reached) still keeps what was typed, with the same notice.
  if (!result.section) return formPagePath(target.publicId, { draft: draftToken, link, page });
  // The entry count the page was drawn with: saved ID numbers are moved up only when the draft still holds that many (a stale page
  // or a second post of the same Remove must not pair an ID with another person's entry).
  const removedEntry = change.kind === "remove" && result.applied ? { startKey: change.startKey, index: change.index } : undefined;
  const contactLinkId = await contactLinkIdFromForm(form, target);
  // A file picked before the button was pressed is kept too, as save does (the page comes back without it otherwise).
  const { uploads, rejected } = await readAttachedUploads(form, scoped, null, await keptFileCounts(ctx, form, target));
  let saved;
  try {
    saved = await saveFormDraft(ctx, {
      formId: target.formId,
      draftToken,
      contactLinkId,
      answers: result.answers,
      onlyKeys,
      fileKeys: uploads.map((upload) => upload.fieldKey),
      // Not a deliberate save: what was typed is kept even when the form does not offer saving to finish later.
      recovery: true,
      removedEntry,
      idStamps: readIdStamps(form),
    });
  } catch (err) {
    // A wrong plain answer must not lose the others: the same path as save, which marks its question.
    if (err instanceof ValidationError) return saveDraftAfterInvalid(ctx, form, target, { answers: result.answers, fields, uploads, contactLinkId, onlyKeys, notice: "saved-invalid", removedEntry });
    throw err;
  }
  for (const upload of uploads) await storeFormUpload(ctx, { formId: target.formId, fieldKey: upload.fieldKey, draftId: saved.draftId, file: upload.file });
  const anchor = repeatAnchorId(change.startKey, result.newIndex ?? undefined);
  // A file that failed its check is not stored; its question is marked, as after an upload.
  const notice = rejected.length > 0 ? { msg: "uploaded-invalid" as const, bad: rejected } : { msg: "entries" as const };
  return formPagePath(target.publicId, { draft: saved.token, link, page, ...notice }) + "#" + anchor;
}
