"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult, ActionState } from "@/app/(staff)/_shared/action-result";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { readFormText } from "@/app/(staff)/_shared/read-form-text";
import { requireCtx } from "@/lib/auth/require-ctx";
import { updateMapping } from "@/server/coa/update-mapping";
import { readMappingForm } from "../_lib/read-mapping-form";

// Changes the external code or name of a mapping.
export async function updateMappingAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await updateMapping(ctx, { mappingId: readFormText(formData, "mappingId"), ...readMappingForm(formData) });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/money/coa");
  return { ok: true };
}
