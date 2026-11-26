"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { ActionResult } from "@/app/(staff)/_shared/action-result";
import { formText } from "@/app/(staff)/_shared/form-text";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { revalidateAgreement } from "@/app/(staff)/money/agreements/_lib/revalidate-agreement";
import { sendAgreementForSigning } from "@/server/agreements/send-agreement-for-signing";

// Prepares the signing envelope (a draft, not sent). The e-signing wizard sends it.
export async function sendForSigningAction(_previous: unknown, formData: FormData): Promise<ActionResult<{ envelopeId: string }>> {
  const agreementId = formText(formData, "agreementId") ?? "";
  try {
    const ctx = await requireCtx();
    const { envelopeId } = await sendAgreementForSigning(ctx, { agreementId });
    revalidateAgreement(agreementId);
    return { ok: true, envelopeId };
  } catch (err) {
    return mapActionError(err);
  }
}
