import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { saveFormDraft } from "@/server/forms/save-form-draft";
import { storeFormUpload } from "@/server/forms/store-form-upload";
import { draftTokenFromForm } from "./draft-token-from-form";
import { formPagePath } from "./form-page-path";
import { formString } from "./form-string";
import type { FormPostTarget } from "./form-post-target";
import { keepTypedAnswers } from "./keep-typed-answers";
import type { PublicFormField } from "./public-form-view";
import type { AttachedUpload } from "./read-attached-uploads";
import type { FormNoticeCode } from "./form-notice-code";

// A submit that failed validation must not lose what the person typed: keep the answers (and any files attached to the
// post) on a draft, creating one when there is none, and send them back to the page with the draft and personal link.
// A draft only takes valid answers, so when some are wrong the valid ones are saved and the wrong ones are left out. The
// wrong questions (only keys that are real questions of this form) go to the page as "bad", so each is marked with its
// own reason; the typed text of a wrong answer is kept on the draft (never an ID number). A wrong ID number also clears
// the one saved earlier, so the old ID can never be submitted in place of the one just typed. When even that cannot be
// saved, the page opens with the "failed" notice and whatever draft there already was; the "invalid" notice is not used
// then, so no question is marked from the older draft. The caller chooses the notice: "invalid" (a submit, full
// check) or "saved-invalid" / "uploaded-invalid" (save draft, upload: only the wrong questions are marked). rejectedKeys are
// file questions whose file failed the checks; they are marked as wrong too.
export async function saveDraftAfterInvalid(
  ctx: Ctx,
  form: FormData,
  target: FormPostTarget,
  kept: { answers: Record<string, unknown>; fields: readonly PublicFormField[]; uploads: AttachedUpload[]; contactLinkId: string | null; notice: FormNoticeCode; rejectedKeys?: readonly string[] },
): Promise<string> {
  const link = formString(form, "link");
  const save = (answers: Record<string, unknown>, clearStoredKeys: string[] = []) =>
    saveFormDraft(ctx, { formId: target.formId, draftToken: draftTokenFromForm(form), contactLinkId: kept.contactLinkId, answers, clearStoredKeys, recovery: true, fileKeys: kept.uploads.map((upload) => upload.fieldKey) });
  try {
    let saved;
    let bad: string[] = [];
    const rejectedKeys = kept.rejectedKeys ?? [];
    try {
      saved = await save(kept.answers);
    } catch (err) {
      if (!(err instanceof ValidationError)) throw err;
      const real = new Set(kept.fields.map((field) => field.key));
      bad = Object.keys(err.fieldErrors).filter((key) => real.has(key));
      const wrong = new Set(Object.keys(err.fieldErrors));
      const clearIds = kept.fields.filter((field) => field.isIdNumber && bad.includes(field.key)).map((field) => field.key);
      saved = await save(Object.fromEntries(Object.entries(kept.answers).filter(([key]) => !wrong.has(key))), clearIds);
      await keepTypedAnswers(ctx, saved.draftId, kept.fields, bad, kept.answers);
    }
    bad = [...new Set([...bad, ...rejectedKeys])];
    for (const upload of kept.uploads) {
      await storeFormUpload(ctx, { formId: target.formId, fieldKey: upload.fieldKey, draftId: saved.draftId, file: upload.file });
    }
    return formPagePath(target.publicId, { draft: saved.token, link, msg: kept.notice, bad });
  } catch {
    return formPagePath(target.publicId, { draft: draftTokenFromForm(form), link, msg: "failed" });
  }
}
