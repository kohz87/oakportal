"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { resendToRecipient } from "@/server/esigning/resend-to-recipient";
import { revalidateEnvelope } from "../_lib/revalidate-envelope";
import { toEsigningActionState, type EsigningActionState } from "../_lib/esigning-action-state";

// Sends a waiting signer their link again (once an hour per signer). The link they already have keeps working.
export async function resendRecipientAction(_previous: EsigningActionState, formData: FormData): Promise<EsigningActionState> {
  const envelopeId = String(formData.get("envelopeId") ?? "");
  const recipientId = String(formData.get("recipientId") ?? "");
  try {
    const ctx = await requireCtx();
    const result = await resendToRecipient(ctx, { envelopeId, recipientId });
    revalidateEnvelope(envelopeId);
    if (result.mailOff) return { ok: true, message: "Nothing was emailed: email is not set up here. Copy the link from the Signers list." };
    return { ok: true, message: result.maybeSent ? "The link email may have been sent: check the Sent Items of the shared mailbox before sending again." : result.emailed ? (result.invitation ? "Invitation emailed: no earlier email had reached them." : "Link emailed again.") : "Link ready. Copy it from the Signers list." };
  } catch (err) {
    return toEsigningActionState(err);
  }
}
