"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult, ActionState } from "@/app/(staff)/_shared/action-result";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createMapping } from "@/server/coa/create-mapping";
import { readMappingForm } from "../_lib/read-mapping-form";

// Maps an account to its code in one accounting system.
export async function createMappingAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await createMapping(ctx, readMappingForm(formData));
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/money/coa");
  return { ok: true };
}
