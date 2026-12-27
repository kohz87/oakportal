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
    // The names the page showed, when the person chose to go on without them.
    const without: unknown = JSON.parse(formText(formData, "withoutJoined") ?? "[]");
    const { envelopeId } = await sendAgreementForSigning(ctx, { agreementId, letterId: formText(formData, "letterId") ?? undefined, withoutJoined: without });
    revalidateAgreement(agreementId);
    return { ok: true, envelopeId };
  } catch (err) {
    return mapActionError(err);
  }
}
