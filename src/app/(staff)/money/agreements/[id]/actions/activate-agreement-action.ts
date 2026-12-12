"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { ActionResult } from "@/app/(staff)/_shared/action-result";
import { formText } from "@/app/(staff)/_shared/form-text";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { revalidateAgreement } from "@/app/(staff)/money/agreements/_lib/revalidate-agreement";
import { activateAgreement } from "@/server/agreements/activate-agreement";

// Manual activation: creates the services and their fee lines from the agreement.
export async function activateAgreementAction(_previous: unknown, formData: FormData): Promise<ActionResult<{ count: number }>> {
  const agreementId = formText(formData, "agreementId") ?? "";
  try {
    const ctx = await requireCtx();
    const result = await activateAgreement(ctx, { agreementId, reason: formText(formData, "reason") }, "MANUAL");
    revalidateAgreement(agreementId);
    return { ok: true, count: result.clientServiceIds.length };
  } catch (err) {
    return mapActionError(err);
  }
}
