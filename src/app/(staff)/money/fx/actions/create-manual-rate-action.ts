"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult, ActionState } from "@/app/(staff)/_shared/action-result";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createManualRate } from "@/server/fx/create-manual-rate";
import { readManualRateForm } from "../_lib/read-manual-rate-form";

// Adds a manual rate to SGD. Errors come back as form messages; success refreshes the page.
export async function createManualRateAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await createManualRate(ctx, readManualRateForm(formData));
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/money/fx");
  return { ok: true };
}
