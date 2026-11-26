"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { resendToRecipient } from "@/server/esigning/resend-to-recipient";
import { revalidateEnvelope } from "../_lib/revalidate-envelope";
import { toEsigningActionState, type EsigningActionState } from "../_lib/esigning-action-state";

// Gives a waiting signer a new link. The old link stops working.
export async function resendRecipientAction(_previous: EsigningActionState, formData: FormData): Promise<EsigningActionState> {
  const envelopeId = String(formData.get("envelopeId") ?? "");
  const recipientId = String(formData.get("recipientId") ?? "");
  try {
    const ctx = await requireCtx();
    const result = await resendToRecipient(ctx, { envelopeId, recipientId });
    revalidateEnvelope(envelopeId);
    return { ok: true, message: result.emailed ? "New link emailed." : "New link ready. Copy it from Signing links." };
  } catch (err) {
    return toEsigningActionState(err);
  }
}
