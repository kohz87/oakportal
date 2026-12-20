// Removes one file a draft kept for a file question, before the draft is submitted. Public (no person signs in), so no permission
// check or audit entry, like storeFormUpload. Only a file of this draft that is not on a submission can be removed; any other
// id (another respondent's, a submitted file, one that is gone) removes nothing and returns false.
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { assertCanSubmitForm } from "@/server/forms/assert-can-submit-form";
import { discardFormUpload } from "@/server/forms/discard-form-upload";

export async function removeDraftUpload(ctx: Ctx, input: { formId: string; draftId: string; uploadId: string }): Promise<boolean> {
  await assertCanSubmitForm(ctx, input.formId);
  const scoped = getScopedDb(ctx);
  const row = await scoped.formUpload.findFirst({
    where: { id: input.uploadId, formId: input.formId, draftId: input.draftId, submissionId: null, fieldKey: { not: null } },
    select: { id: true, fileId: true },
  });
  if (!row) return false;
  await discardFormUpload(ctx, { uploadId: row.id, fileId: row.fileId });
  return true;
}
