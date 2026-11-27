import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { saveFormDraft } from "@/server/forms/save-form-draft";
import { storeFormUpload } from "@/server/forms/store-form-upload";
import { draftTokenFromForm } from "./draft-token-from-form";
import { formPagePath } from "./form-page-path";
import { formString } from "./form-string";
import type { FormPostTarget } from "./form-post-target";
import type { AttachedUpload } from "./read-attached-uploads";

// A submit that failed validation must not lose what the person typed: keep the answers (and any files attached to the
// post) on a draft, creating one when there is none, and send them back to the page with the draft and personal link.
// A draft only takes valid answers, so when some are wrong the valid ones are saved and the wrong ones are left out; the
// page then marks the questions that are missing or wrong from that saved draft. When even that cannot be saved, the page
// opens with the "failed" notice and whatever draft there already was; the "invalid" notice is not used then, so no question is marked from the older draft.
export async function saveDraftAfterInvalid(
  ctx: Ctx,
  form: FormData,
  target: FormPostTarget,
  kept: { answers: Record<string, unknown>; uploads: AttachedUpload[]; contactLinkId: string | null },
): Promise<string> {
  const link = formString(form, "link");
  const save = (answers: Record<string, unknown>) =>
    saveFormDraft(ctx, { formId: target.formId, draftToken: draftTokenFromForm(form), contactLinkId: kept.contactLinkId, answers });
  try {
    let saved;
    try {
      saved = await save(kept.answers);
    } catch (err) {
      if (!(err instanceof ValidationError)) throw err;
      const wrong = new Set(Object.keys(err.fieldErrors));
      saved = await save(Object.fromEntries(Object.entries(kept.answers).filter(([key]) => !wrong.has(key))));
    }
    for (const upload of kept.uploads) {
      await storeFormUpload(ctx, { formId: target.formId, fieldKey: upload.fieldKey, draftId: saved.draftId, file: upload.file });
    }
    return formPagePath(target.publicId, { draft: saved.token, link, msg: "invalid" });
  } catch {
    return formPagePath(target.publicId, { draft: draftTokenFromForm(form), link, msg: "failed" });
  }
}
