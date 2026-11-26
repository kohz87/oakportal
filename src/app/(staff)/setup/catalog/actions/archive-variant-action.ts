"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { archiveServiceVariant } from "@/server/catalog/archive-service-variant";
import { readFormText } from "../../../_shared/read-form-text";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";

// Archives a variant. Client services that already use it keep their link.
export async function archiveVariantAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await archiveServiceVariant(ctx, { variantId: readFormText(formData, "variantId") });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/setup/catalog");
  return { ok: true };
}
