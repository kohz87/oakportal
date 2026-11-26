"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { reopenOccurrence } from "@/server/billing/mutate/reopen-occurrence";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { readFormText } from "../../../_shared/read-form-text";

// Puts a billed or waived occurrence back to open.
export async function reopenOccurrenceAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await reopenOccurrence(ctx, { id: readFormText(formData, "id") });
    revalidatePath("/money/billing");
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
