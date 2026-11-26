"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { restoreDeletedItem } from "@/server/recycle-bin/restore-deleted-item";
import { readFormText } from "../../../_shared/read-form-text";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Puts one record back out of the bin. Layout-wide revalidation refreshes the company and vault lists as well.
export async function restoreDeletedItemAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await restoreDeletedItem(ctx, { kind: readFormText(formData, "kind"), id: readFormText(formData, "id") });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
