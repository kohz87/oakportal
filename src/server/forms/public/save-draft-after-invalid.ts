import type { Ctx } from "@/lib/ctx/types";
import { draftTokenFromForm } from "./draft-token-from-form";
import { formPagePath } from "./form-page-path";
import { formString } from "./form-string";
import type { FormPostTarget } from "./form-post-target";
import { keepAnswersOnDraft, type KeepInput } from "./keep-answers-on-draft";
import { pageOfFailedPost } from "./page-of-failed-post";

// A submit that failed validation must not lose what the person typed: keep the answers (and any files attached to the
// post) on a draft, creating one when there is none, and send them back to the page with the draft and personal link.
// What is kept and how is in keepAnswersOnDraft (valid answers saved, wrong ones' typed text kept, a wrong ID cleared). The
// wrong questions (only keys that are real questions of this form) go to the page as "bad", so each is marked with its
// own reason. A paged form opens on the page of the first wrong question (or the stop block), a single page form as before.
// When even that cannot be saved, the page opens with the "failed" notice and whatever draft there already was. The caller
// chooses the notice: "invalid" (a submit, full check), "saved-invalid" / "uploaded-invalid" (save draft, upload: only
// the wrong questions are marked) or "stopped". rejectedKeys are file questions whose file failed the checks.
export async function saveDraftAfterInvalid(ctx: Ctx, form: FormData, target: FormPostTarget, kept: KeepInput): Promise<string> {
  const link = formString(form, "link");
  const postedPage = formString(form, "page") || null;
  const result = await keepAnswersOnDraft(ctx, form, target, kept);
  if (!result) return formPagePath(target.publicId, { draft: draftTokenFromForm(form), link, msg: "failed", page: postedPage });
  const page = await pageOfFailedPost(ctx, { draftId: result.draftId, formId: target.formId, fields: kept.fields, bad: result.bad, notice: kept.notice, postedPage });
  return formPagePath(target.publicId, { draft: result.token, link, msg: kept.notice, bad: result.bad, page });
}
