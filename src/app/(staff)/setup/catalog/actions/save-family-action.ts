"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createServiceFamily } from "@/server/catalog/create-service-family";
import { updateServiceFamily } from "@/server/catalog/update-service-family";
import { readDisplayOrder } from "../_lib/read-display-order";
import { readFormText } from "../../../_shared/read-form-text";
import { readOptionalText } from "../../../_shared/read-optional-text";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Creates a service family, or updates it when the form carries a familyId.
export async function saveFamilyAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  const familyId = readFormText(formData, "familyId");
  const fields = {
    code: readFormText(formData, "code"),
    name: readFormText(formData, "name"),
    description: readOptionalText(formData, "description"),
    displayColor: readFormText(formData, "displayColor") || undefined,
    displayOrder: readDisplayOrder(readFormText(formData, "displayOrder")),
  };
  try {
    const ctx = await requireCtx();
    if (familyId) await updateServiceFamily(ctx, { familyId, ...fields });
    else await createServiceFamily(ctx, fields);
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/setup/catalog");
  return { ok: true };
}
