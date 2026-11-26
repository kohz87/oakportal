"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { getRecipientLink } from "@/server/esigning/get-recipient-link";
import { toEsigningActionState, type RecipientLinkState } from "../_lib/esigning-action-state";

// The signing link of one signer, for the Copy button. Audited by the service.
export async function getRecipientLinkAction(envelopeId: string, recipientId: string): Promise<RecipientLinkState> {
  try {
    const ctx = await requireCtx();
    const result = await getRecipientLink(ctx, { envelopeId, recipientId });
    return { ok: true, url: result.url };
  } catch (err) {
    const state = toEsigningActionState(err);
    return { ok: false, error: state.error };
  }
}
