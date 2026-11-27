"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { pauseClientService } from "@/server/client-services/pause-client-service";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { isProposalResult } from "../../_shared/is-proposal-result";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateWork } from "../../_shared/revalidate-work";

// Pauses a service. An agent's request is sent for approval instead of being applied.
export async function pauseServiceAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    const result = await pauseClientService(ctx, { clientServiceId: formText(formData, "clientServiceId") ?? "" });
    if (isProposalResult(result)) {
      return { ok: false, error: "This change was sent for approval instead of being applied.", fieldErrors: {} };
    }
  } catch (err) {
    return mapActionError(err);
  }
  revalidateWork();
  return { ok: true };
}
