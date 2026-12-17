"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { startEnvelopeFromGenerated } from "@/server/generation/start-envelope-from-generated";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Starts a draft envelope from the ticked finalised documents of one company, and returns it for the list to open the wizard on.
// Nothing is sent.
export async function sendGeneratedForSigningAction(documentIds: string[]): Promise<ActionResult<{ envelopeId: string }>> {
  try {
    const ctx = await requireCtx();
    const { envelopeId } = await startEnvelopeFromGenerated(ctx, documentIds);
    return { ok: true, envelopeId };
  } catch (err) {
    return mapActionError(err);
  }
}
