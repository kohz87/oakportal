"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { deliverSignerLink } from "@/server/esigning/deliver-signer-link";
import { revalidateEnvelope } from "../_lib/revalidate-envelope";
import { signerLinkOutcomeText } from "../_lib/signer-link-outcome-text";
import { toEsigningActionState, type EsigningActionState } from "../_lib/esigning-action-state";

// Sends one unavailable signer a new link (by email when the envelope is EMAIL). The outcome says what really happened.
export async function sendNewLinkAction(_previous: EsigningActionState, formData: FormData): Promise<EsigningActionState> {
  const envelopeId = String(formData.get("envelopeId") ?? "");
  const recipientId = String(formData.get("recipientId") ?? "");
  try {
    const ctx = await requireCtx();
    const result = await deliverSignerLink(ctx, { envelopeId, recipientId });
    revalidateEnvelope(envelopeId);
    return { ok: true, ...signerLinkOutcomeText({ ...result, changed: false }) };
  } catch (err) {
    return toEsigningActionState(err);
  }
}
