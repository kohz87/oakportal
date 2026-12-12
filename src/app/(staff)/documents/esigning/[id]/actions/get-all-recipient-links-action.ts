"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { getRecipientLinks } from "@/server/esigning/get-recipient-links";
import { toEsigningActionState } from "../_lib/esigning-action-state";

// The signing links of every signer still to sign, for the Copy all links button. Audited by the service.
export async function getAllRecipientLinksAction(
  envelopeId: string,
): Promise<{ ok: true; links: { name: string; url: string }[] } | { ok: false; error: string }> {
  try {
    const ctx = await requireCtx();
    const result = await getRecipientLinks(ctx, { envelopeId });
    return { ok: true, links: result.links };
  } catch (err) {
    const state = toEsigningActionState(err);
    return { ok: false, error: state.error };
  }
}
