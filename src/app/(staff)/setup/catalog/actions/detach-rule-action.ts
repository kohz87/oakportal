"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { detachVariantRule } from "@/server/catalog/detach-variant-rule";
import { readFormText } from "../../../_shared/read-form-text";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Detaches a rule from a variant. The link is kept, so attaching it again revives it.
export async function detachRuleAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await detachVariantRule(ctx, {
      variantId: readFormText(formData, "variantId"),
      ruleId: readFormText(formData, "ruleId"),
    });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/setup/catalog");
  return { ok: true };
}
