"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { endService } from "@/server/client-services/end-service";
import { pauseClientService } from "@/server/client-services/pause-client-service";
import { resumeClientService } from "@/server/client-services/resume-client-service";
import { setServiceOwner } from "@/server/client-services/set-service-owner";
import type { ActionState } from "../../_shared/action-result";
import { ownerChanged } from "./owner-changed";
import { formText } from "../../_shared/form-text";
import { isProposed } from "@/lib/proposals/is-proposed";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateWork } from "../../_shared/revalidate-work";

// The Edit service dialog's Save: moves the service to Active (resume), Paused (pause) or Ended (needs an end date, or the save is
// refused beside that field), then sets the owner of the client (when it was changed). If the status fails, the owner is not touched;
// if the owner fails after the status was saved, the message says the status was saved and the owner was not.
export async function changeServiceStatusAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const clientServiceId = formText(formData, "clientServiceId") ?? "";
  const status = formText(formData, "status");
  const endDate = formText(formData, "endDate");
  if (status === "ENDED" && status !== formText(formData, "current") && !endDate) {
    return { ok: false, error: "Enter the end date to end this service.", fieldErrors: { endDate: ["Enter the end date to end this service."] } };
  }
  let statusSaved = false;
  try {
    const ctx = await requireCtx();
    if (status !== formText(formData, "current")) {
      let result: unknown;
      if (status === "PAUSED") result = await pauseClientService(ctx, { clientServiceId });
      else if (status === "ACTIVE") result = await resumeClientService(ctx, { clientServiceId });
      else if (status === "ENDED") result = await endService(ctx, { clientServiceId, endDate: endDate ?? "", reason: null });
      else return { ok: false, error: "Choose a status.", fieldErrors: { status: ["Choose a status."] } };
      if (isProposed(result)) {
        const ownerNote = ownerChanged(formData) ? " The owner was not changed." : "";
        return { ok: false, error: "This change was sent for approval instead of being applied." + ownerNote, fieldErrors: {} };
      }
      statusSaved = true;
    }
    if (ownerChanged(formData)) {
      try {
        await setServiceOwner(ctx, { clientServiceId, ownerUserId: formText(formData, "owner") ?? null });
      } catch (err) {
        const failure = mapActionError(err);
        if (!statusSaved) return failure;
        revalidateWork();
        return { ...failure, error: "The status was saved, but the owner was not. " + failure.error };
      }
      revalidatePath("/companies", "layout");
    }
  } catch (err) {
    // The status change failed (the owner is only saved after it), so nothing was saved.
    return mapActionError(err);
  }
  revalidateWork();
  return { ok: true };
}
