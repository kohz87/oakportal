"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { markOccurrencesBilled } from "@/server/billing/mutate/mark-occurrences-billed";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { readFormText } from "../../../_shared/read-form-text";

// Marks the selected open occurrences billed, with a billed date and an optional invoice reference.
export async function markOccurrencesBilledAction(_previous: ActionState, formData: FormData): Promise<ActionResult<{ billed: number }>> {
  try {
    const ctx = await requireCtx();
    const result = await markOccurrencesBilled(ctx, {
      ids: formData.getAll("ids").map(String),
      billedDate: readFormText(formData, "billedDate"),
      externalReference: readFormText(formData, "externalReference"),
    });
    revalidatePath("/money/billing");
    revalidatePath("/companies");
    return { ok: true, billed: result.billed };
  } catch (err) {
    return mapActionError(err);
  }
}
