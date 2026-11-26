"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { enterOccurrenceQuantity } from "@/server/billing/mutate/enter-occurrence-quantity";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { readFormText } from "../../../_shared/read-form-text";

// Enters the quantity of a tiered postpaid occurrence; the service prices it from the fee line's tiers.
export async function enterOccurrenceQuantityAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await enterOccurrenceQuantity(ctx, { id: readFormText(formData, "id"), quantity: readFormText(formData, "quantity") });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/money/billing");
  return { ok: true };
}
