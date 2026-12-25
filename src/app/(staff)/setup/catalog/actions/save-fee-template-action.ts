"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { readFeeTiers } from "@/app/(staff)/companies/[id]/_components/fee-lines/read-fee-tiers";
import { createFeeTemplate } from "@/server/billing/fee-templates/create-fee-template";
import { updateFeeTemplate } from "@/server/billing/fee-templates/update-fee-template";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { readFormText } from "../../../_shared/read-form-text";

// Adds a default fee to a variant, or changes one when the form carries a templateId.
export async function saveFeeTemplateAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  const templateId = readFormText(formData, "templateId");
  const fields = {
    description: readFormText(formData, "description"),
    defaultAmount: readFormText(formData, "defaultAmount") || null,
    billingFrequency: readFormText(formData, "billingFrequency"),
    billingTiming: readFormText(formData, "billingTiming"),
    postpaidTrigger: readFormText(formData, "postpaidTrigger") || null,
    tieredPricing: readFeeTiers(formData),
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
