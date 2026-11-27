"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createServiceVariant } from "@/server/catalog/create-service-variant";
import { updateServiceVariant } from "@/server/catalog/update-service-variant";
import { readDisplayOrder } from "../_lib/read-display-order";
import { readScopeField } from "../_lib/read-scope-field";
import { readFormText } from "../../../_shared/read-form-text";
import { readOptionalText } from "../../../_shared/read-optional-text";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Creates a variant under a family, or updates it when the form carries a variantId.
export async function saveVariantAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  const variantId = readFormText(formData, "variantId");
  const fields = {
    code: readFormText(formData, "code"),
    name: readFormText(formData, "name"),
    description: readOptionalText(formData, "description"),
    serviceCadence: readFormText(formData, "serviceCadence"),
    customCadenceLabel: readOptionalText(formData, "customCadenceLabel"),
    displayOrder: readDisplayOrder(readFormText(formData, "displayOrder")),
    monitoringProfiles: formData.getAll("monitoringProfiles").map(String),
    sowPartialId: readScopeField(formData),
  };
  try {
    const ctx = await requireCtx();
    if (variantId) {
      await updateServiceVariant(ctx, { variantId, ...fields });
    } else {
      await createServiceVariant(ctx, { familyId: readFormText(formData, "familyId"), ...fields });
    }
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/setup/catalog");
  return { ok: true };
}
