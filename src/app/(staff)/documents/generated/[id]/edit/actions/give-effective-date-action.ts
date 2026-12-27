"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { giveEffectiveDate } from "@/server/agreements/give-effective-date";
import type { ActionResult } from "../../../../../_shared/action-result";
import { mapActionError } from "../../../../../_shared/map-action-error";

// Puts the effective date typed in a document into its agreement too. asks: nothing was done yet, because this finalised letter would be unlocked; unlocked: the one that was.
export async function giveEffectiveDateAction(input: { documentId: string; day: string; unlock: boolean }): Promise<ActionResult<{ asks: string | null; unlocked: string | null }>> {
  try {
    const { agreementId, asks, unlocked } = await giveEffectiveDate(await requireCtx(), input);
    revalidatePath("/money/agreements/" + agreementId);
    return { ok: true, asks, unlocked };
  } catch (err) {
    return mapActionError(err);
  }
}
