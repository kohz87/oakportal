"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { fixEmailAndResend } from "@/server/esigning/fix-email-and-resend";
import { revalidateEnvelope } from "../_lib/revalidate-envelope";
import { signerLinkOutcomeText } from "../_lib/signer-link-outcome-text";
import { toEsigningActionState, type EsigningActionState } from "../_lib/esigning-action-state";

// Corrects a signer's email, delivers their link to the new address and says what really happened.
export async function fixRecipientEmailAction(_previous: EsigningActionState, formData: FormData): Promise<EsigningActionState> {
  const envelopeId = String(formData.get("envelopeId") ?? "");
  const recipientId = String(formData.get("recipientId") ?? "");
  try {
    const ctx = await requireCtx();
    const result = await fixEmailAndResend(ctx, { envelopeId, recipientId, email: formData.get("email") ?? "" });
    revalidateEnvelope(envelopeId);
    return { ok: true, ...signerLinkOutcomeText(result) };
  } catch (err) {
    return toEsigningActionState(err);
  }
}
