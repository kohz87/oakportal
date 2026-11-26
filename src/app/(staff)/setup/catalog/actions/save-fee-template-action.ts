"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createFeeTemplate } from "@/server/billing/fee-templates/create-fee-template";
import { updateFeeTemplate } from "@/server/billing/fee-templates/update-fee-template";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { readFormText } from "../../../_shared/read-form-text";
import { readTieredFromForm } from "../_lib/read-tiered-from-form";

// Adds a default fee to a variant, or changes one when the form carries a templateId.
export async function saveFeeTemplateAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  const templateId = readFormText(formData, "templateId");
  const fields = {
    description: readFormText(formData, "description"),
    defaultAmount: readFormText(formData, "defaultAmount") || null,
    currency: "SGD",
    billingFrequency: readFormText(formData, "billingFrequency"),
    customFrequencyLabel: null,
    billingTiming: readFormText(formData, "billingTiming"),
    postpaidTrigger: readFormText(formData, "postpaidTrigger") || null,
    tieredPricing: formData.get("tiered") === "on" ? readTieredFromForm(formData) : null,
    displayOrder: 0,
  };
  try {
    const ctx = await requireCtx();
    if (templateId) {
      await updateFeeTemplate(ctx, { id: templateId, ...fields });
    } else {
      await createFeeTemplate(ctx, { variantId: readFormText(formData, "variantId"), ...fields });
    }
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/setup/catalog");
  return { ok: true };
}
