"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { ActionResult } from "@/app/(staff)/_shared/action-result";
import { formText } from "@/app/(staff)/_shared/form-text";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { revalidateAgreement } from "@/app/(staff)/money/agreements/_lib/revalidate-agreement";
import { terminateAgreement } from "@/server/agreements/terminate-agreement";

// Cancels the agreement. An effective agreement ends its services today.
export async function terminateAgreementAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const agreementId = formText(formData, "agreementId") ?? "";
  try {
    const ctx = await requireCtx();
    await terminateAgreement(ctx, { agreementId, reason: formText(formData, "reason") ?? "" });
    revalidateAgreement(agreementId);
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
