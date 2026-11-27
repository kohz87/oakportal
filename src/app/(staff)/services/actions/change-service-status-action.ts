"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { endService } from "@/server/client-services/end-service";
import { pauseClientService } from "@/server/client-services/pause-client-service";
import { resumeClientService } from "@/server/client-services/resume-client-service";
import type { ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { isProposalResult } from "../../_shared/is-proposal-result";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateWork } from "../../_shared/revalidate-work";

// The Edit service dialog's Save: moves a service to Active (resume), Paused (pause) or Ended (needs an end date).
export async function changeServiceStatusAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const clientServiceId = formText(formData, "clientServiceId") ?? "";
  const status = formText(formData, "status");
  try {
    const ctx = await requireCtx();
    if (status === formText(formData, "current")) return { ok: true };
    let result: unknown;
    if (status === "PAUSED") result = await pauseClientService(ctx, { clientServiceId });
    else if (status === "ACTIVE") result = await resumeClientService(ctx, { clientServiceId });
    else if (status === "ENDED") {
      result = await endService(ctx, { clientServiceId, endDate: formText(formData, "endDate") ?? "", reason: null });
    } else return { ok: false, error: "Choose a status.", fieldErrors: {} };
    if (isProposalResult(result)) {
      return { ok: false, error: "This change was sent for approval instead of being applied.", fieldErrors: {} };
    }
  } catch (err) {
    return mapActionError(err);
  }
  revalidateWork();
  return { ok: true };
}
