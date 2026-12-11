"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { setServiceOwner } from "@/server/client-services/set-service-owner";
import type { ActionResult, ActionState } from "../../_shared/action-result";
import { formText } from "../../_shared/form-text";
import { mapActionError } from "../../_shared/map-action-error";
import { revalidateWork } from "../../_shared/revalidate-work";

// Saves the Assign client owner dialog. The owner belongs to the client, so the change covers every service of that client;
// setServiceOwner checks the permissions and writes the audit entry. The result carries the service the dialog was opened for,
// so the list can scroll back to its row.
export async function assignClientOwnerAction(_previous: ActionState<{ id: string }>, formData: FormData): Promise<ActionResult<{ id: string }>> {
  const clientServiceId = formText(formData, "clientServiceId") ?? "";
  try {
    const ctx = await requireCtx();
    await setServiceOwner(ctx, { clientServiceId, ownerUserId: formText(formData, "owner") ?? null });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateWork();
  // The company page lists its services and owner too, so it must show the new owner.
  revalidatePath("/companies", "layout");
  return { ok: true, id: clientServiceId };
}
