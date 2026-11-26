"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { waiveOccurrence } from "@/server/billing/mutate/waive-occurrence";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { readFormText } from "../../../_shared/read-form-text";

// Waives one open occurrence with a reason.
export async function waiveOccurrenceAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await waiveOccurrence(ctx, { id: readFormText(formData, "id"), reason: readFormText(formData, "reason") });
    revalidatePath("/money/billing");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
