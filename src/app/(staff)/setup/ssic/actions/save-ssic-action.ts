"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createSsicCode } from "@/server/ssic/create-ssic-code";
import { updateSsicCode } from "@/server/ssic/update-ssic-code";
import { readFormText } from "../../../_shared/read-form-text";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Adds a code, or changes one when the form carries its id. The service checks permission and writes the audit entry.
export async function saveSsicAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  const ssicId = readFormText(formData, "ssicId");
  const input = { code: readFormText(formData, "code"), description: readFormText(formData, "description") };
  try {
    const ctx = await requireCtx();
    if (ssicId) await updateSsicCode(ctx, { ...input, ssicId });
    else await createSsicCode(ctx, input);
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/setup/ssic");
  return { ok: true };
}
