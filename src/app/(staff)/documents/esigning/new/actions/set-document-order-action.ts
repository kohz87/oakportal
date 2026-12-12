"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { setEnvelopeDocumentOrder } from "@/server/esigning/set-envelope-document-order";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// Saves the order of the documents in a draft envelope.
export async function setDocumentOrderAction(input: unknown): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await setEnvelopeDocumentOrder(ctx, input);
    revalidatePath("/documents/esigning");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
