"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { revalidateEnvelope } from "../_lib/revalidate-envelope";
import { toEsigningActionState, type EsigningActionState } from "../_lib/esigning-action-state";

// Sends a draft envelope for signing.
export async function sendEnvelopeAction(_previous: EsigningActionState, formData: FormData): Promise<EsigningActionState> {
  const envelopeId = String(formData.get("envelopeId") ?? "");
  try {
    const ctx = await requireCtx();
    const result = await sendEnvelope(ctx, { envelopeId });
    revalidateEnvelope(envelopeId);
    return {
      ok: true,
      message: result.emailFailed.length > 0
        ? "Sent. Some emails could not be delivered; copy those signers' links instead."
        : "Sent for signing.",
    };
  } catch (err) {
    return toEsigningActionState(err);
  }
}
