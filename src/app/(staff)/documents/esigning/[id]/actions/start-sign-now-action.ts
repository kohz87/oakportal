"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { startSignNow } from "@/server/esigning/start-sign-now";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// Opens the signing page for the signed-in person's own signer row. Returns the hand-off address for the browser to open.
export async function startSignNowAction(input: { envelopeId: string; mode: "auto" | "hand" }): Promise<ActionResult<{ url: string }>> {
  try {
    const ctx = await requireCtx();
    const result = await startSignNow(ctx, input);
    return { ok: true, url: result.url };
  } catch (err) {
    return mapActionError(err);
  }
}
