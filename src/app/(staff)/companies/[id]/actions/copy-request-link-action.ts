"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { getRequestLink } from "@/server/requests/get-request-link";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Returns the public link of a request for the Copy link button. Changes nothing.
export async function copyRequestLinkAction(requestId: string): Promise<ActionResult<{ link: string }>> {
  try {
    const ctx = await requireCtx();
    const link = await getRequestLink(ctx, requestId);
    return { ok: true, link };
  } catch (err) {
    return mapActionError(err);
  }
}
