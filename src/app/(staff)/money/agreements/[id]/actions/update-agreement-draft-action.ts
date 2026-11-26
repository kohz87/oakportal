"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { ValidationError } from "@/lib/errors";
import type { ActionResult } from "@/app/(staff)/_shared/action-result";
import { formText } from "@/app/(staff)/_shared/form-text";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { revalidateAgreement } from "@/app/(staff)/money/agreements/_lib/revalidate-agreement";
import { updateAgreementDraft } from "@/server/agreements/update-agreement-draft";

// Saves the draft editor. The editor posts its whole state as JSON in the "payload" field.
export async function updateAgreementDraftAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const agreementId = formText(formData, "agreementId") ?? "";
  try {
    const raw = formText(formData, "payload");
    if (!raw) throw new ValidationError("Nothing to save.");
    let payload: unknown;
    try {
      payload = JSON.parse(raw);
    } catch {
      throw new ValidationError("The draft could not be read. Reload the page and try again.");
    }
    const ctx = await requireCtx();
    await updateAgreementDraft(ctx, { ...(payload as Record<string, unknown>), agreementId });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateAgreement(agreementId);
  return { ok: true };
}
