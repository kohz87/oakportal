"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { voidEnvelope } from "@/server/esigning/void-envelope";
import { revalidateEnvelope } from "../_lib/revalidate-envelope";
import { toEsigningActionState, type EsigningActionState } from "../_lib/esigning-action-state";

// Voids a sent envelope with a reason. Every link stops working.
export async function voidEnvelopeAction(_previous: EsigningActionState, formData: FormData): Promise<EsigningActionState> {
  const envelopeId = String(formData.get("envelopeId") ?? "");
  try {
    const ctx = await requireCtx();
    await voidEnvelope(ctx, { envelopeId, reason: String(formData.get("reason") ?? "").trim() || "Voided by staff" });
    revalidateEnvelope(envelopeId);
    return { ok: true, message: "Envelope voided." };
  } catch (err) {
    return toEsigningActionState(err);
  }
}
