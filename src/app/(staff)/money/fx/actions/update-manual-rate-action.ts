"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult, ActionState } from "@/app/(staff)/_shared/action-result";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { readFormText } from "@/app/(staff)/_shared/read-form-text";
import { requireCtx } from "@/lib/auth/require-ctx";
import { updateManualRate } from "@/server/fx/update-manual-rate";
import { readManualRateForm } from "../_lib/read-manual-rate-form";

// Changes a manual rate's rate, date or reason. The currency is fixed once a rate is saved.
export async function updateManualRateAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    const fields = readManualRateForm(formData);
    await updateManualRate(ctx, {
      rateId: readFormText(formData, "rateId"),
      rate: fields.rate,
      rateDate: fields.rateDate,
      reason: fields.reason,
    });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/money/fx");
  return { ok: true };
}
