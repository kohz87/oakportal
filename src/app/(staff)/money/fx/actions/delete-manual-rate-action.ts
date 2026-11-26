"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult, ActionState } from "@/app/(staff)/_shared/action-result";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { readFormText } from "@/app/(staff)/_shared/read-form-text";
import { requireCtx } from "@/lib/auth/require-ctx";
import { deleteManualRate } from "@/server/fx/delete-manual-rate";

// Deletes one manual rate. MAS rates are refused by the service.
export async function deleteManualRateAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await deleteManualRate(ctx, { rateId: readFormText(formData, "rateId") });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/money/fx");
  return { ok: true };
}
