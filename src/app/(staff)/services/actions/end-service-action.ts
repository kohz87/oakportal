"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { endService } from "@/server/client-services/end-service";
import type { ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { isProposalResult } from "../../_shared/is-proposal-result";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateWork } from "../../_shared/revalidate-work";

// Ends a service on a date. Open deadlines after that date are cancelled by the service.
export async function endServiceAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const ctx = await requireCtx();
    const result = await endService(ctx, {
      clientServiceId: formText(formData, "clientServiceId") ?? "",
      endDate: formText(formData, "endDate") ?? "",
      reason: formText(formData, "reason"),
    });
    if (isProposalResult(result)) {
      return { ok: false, error: "This change was sent for approval instead of being applied.", fieldErrors: {} };
    }
  } catch (err) {
    return mapActionError(err);
  }
  revalidateWork();
  return { ok: true };
}
