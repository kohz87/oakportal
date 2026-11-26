"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { ConflictError } from "@/lib/errors";
import { fixRecipientEmail } from "@/server/esigning/fix-recipient-email";
import { resendToRecipient } from "@/server/esigning/resend-to-recipient";
import { revalidateEnvelope } from "../_lib/revalidate-envelope";
import { toEsigningActionState, type EsigningActionState } from "../_lib/esigning-action-state";

// Corrects a signer's email and sends them a fresh link to the new address.
export async function fixRecipientEmailAction(_previous: EsigningActionState, formData: FormData): Promise<EsigningActionState> {
  const envelopeId = String(formData.get("envelopeId") ?? "");
  const recipientId = String(formData.get("recipientId") ?? "");
  try {
    const ctx = await requireCtx();
    await fixRecipientEmail(ctx, { envelopeId, recipientId, email: formData.get("email") ?? "" });
    try {
      await resendToRecipient(ctx, { envelopeId, recipientId });
    } catch (err) {
      // A signer who is not waiting needs no new link; the email is still corrected.
      if (!(err instanceof ConflictError)) throw err;
    }
    revalidateEnvelope(envelopeId);
    return { ok: true, message: "Email saved and the link sent again." };
  } catch (err) {
    return toEsigningActionState(err);
  }
}
