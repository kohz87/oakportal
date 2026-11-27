"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { resendToRecipient } from "@/server/esigning/resend-to-recipient";
import { revalidateEnvelope } from "../_lib/revalidate-envelope";
import { toEsigningActionState, type EsigningActionState } from "../_lib/esigning-action-state";

// Sends a new link to every signer who is still waiting to sign.
export async function remindSignersAction(_previous: EsigningActionState, formData: FormData): Promise<EsigningActionState> {
  const envelopeId = String(formData.get("envelopeId") ?? "");
  try {
    const ctx = await requireCtx();
    const envelope = await getEnvelope(ctx, { envelopeId });
    const waiting = envelope.recipients.filter(
      (recipient) => recipient.type === "SIGNER" && (recipient.status === "NOTIFIED" || recipient.status === "VIEWED"),
    );
    if (waiting.length === 0) return { ok: false, error: "No signer is waiting to sign.", fieldErrors: {} };
    for (const recipient of waiting) await resendToRecipient(ctx, { envelopeId, recipientId: recipient.id });
    revalidateEnvelope(envelopeId);
    return { ok: true, message: waiting.length === 1 ? "Reminder sent." : "Reminders sent." };
  } catch (err) {
    return toEsigningActionState(err);
  }
}
