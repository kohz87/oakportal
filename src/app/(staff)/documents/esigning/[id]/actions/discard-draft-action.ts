"use server";

import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/require-ctx";
import { discardEnvelopeDraft } from "@/server/esigning/discard-envelope-draft";
import { revalidateEnvelope } from "../_lib/revalidate-envelope";
import { toEsigningActionState, type EsigningActionState } from "../_lib/esigning-action-state";

// Discards a never-sent draft, then goes back to the e-signing list.
export async function discardDraftAction(_previous: EsigningActionState, formData: FormData): Promise<EsigningActionState> {
  const envelopeId = String(formData.get("envelopeId") ?? "");
  try {
    const ctx = await requireCtx();
    await discardEnvelopeDraft(ctx, { envelopeId });
    revalidateEnvelope(envelopeId);
  } catch (err) {
    return toEsigningActionState(err);
  }
  redirect("/documents/esigning");
}
