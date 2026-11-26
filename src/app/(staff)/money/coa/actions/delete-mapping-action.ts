"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult, ActionState } from "@/app/(staff)/_shared/action-result";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { readFormText } from "@/app/(staff)/_shared/read-form-text";
import { requireCtx } from "@/lib/auth/require-ctx";
import { deleteMapping } from "@/server/coa/delete-mapping";

// Removes a mapping.
export async function deleteMappingAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await deleteMapping(ctx, { mappingId: readFormText(formData, "mappingId") });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/money/coa");
  return { ok: true };
}
