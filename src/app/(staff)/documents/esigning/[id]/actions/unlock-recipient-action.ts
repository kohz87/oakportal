"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { unlockRecipient } from "@/server/esigning/unlock-recipient";
import { revalidateEnvelope } from "../_lib/revalidate-envelope";
import { toEsigningActionState, type EsigningActionState } from "../_lib/esigning-action-state";

// Lets a signer who was locked out by wrong access codes ask for a new code again.
export async function unlockRecipientAction(_previous: EsigningActionState, formData: FormData): Promise<EsigningActionState> {
  const envelopeId = String(formData.get("envelopeId") ?? "");
  const recipientId = String(formData.get("recipientId") ?? "");
  try {
    const ctx = await requireCtx();
    await unlockRecipient(ctx, { envelopeId, recipientId });
    revalidateEnvelope(envelopeId);
    return { ok: true, message: "Signer unlocked. They can ask for a new code." };
  } catch (err) {
    return toEsigningActionState(err);
  }
}
