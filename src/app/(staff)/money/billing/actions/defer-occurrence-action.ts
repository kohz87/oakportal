"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { deferOccurrence } from "@/server/billing/mutate/defer-occurrence";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { readFormText } from "../../../_shared/read-form-text";

// Moves the expected date of one open occurrence, with a reason.
export async function deferOccurrenceAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await deferOccurrence(ctx, {
      id: readFormText(formData, "id"),
      date: readFormText(formData, "date"),
      reason: readFormText(formData, "reason"),
    });
    revalidatePath("/money/billing");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
