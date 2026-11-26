import type { Ctx } from "@/lib/ctx/types";
import { saveFormDraft } from "@/server/forms/save-form-draft";
import { storeFormUpload } from "@/server/forms/store-form-upload";
import { draftTokenFromForm } from "./draft-token-from-form";
import { formPagePath } from "./form-page-path";
import { formString } from "./form-string";
import type { FormPostTarget } from "./form-post-target";
import type { AttachedUpload } from "./read-attached-uploads";

// A submit that failed validation must not lose what the person typed: keep the answers (and any files attached to the
// post) on a draft, creating one when there is none, and send them back to the page with the draft and personal link.
// When even the draft cannot be saved, the page still opens with the notice and whatever draft there already was.
export async function saveDraftAfterInvalid(
  ctx: Ctx,
  form: FormData,
  target: FormPostTarget,
  kept: { answers: Record<string, unknown>; uploads: AttachedUpload[]; contactLinkId: string | null },
): Promise<string> {
  const link = formString(form, "link");
  try {
    const saved = await saveFormDraft(ctx, {
      formId: target.formId,
      draftToken: draftTokenFromForm(form),
      contactLinkId: kept.contactLinkId,
      answers: kept.answers,
    });
    for (const upload of kept.uploads) {
      await storeFormUpload(ctx, { formId: target.formId, fieldKey: upload.fieldKey, draftId: saved.draftId, file: upload.file });
    }
    return formPagePath(target.publicId, { draft: saved.token, link, msg: "invalid" });
  } catch {
    return formPagePath(target.publicId, { draft: draftTokenFromForm(form), link, msg: "invalid" });
  }
}
