"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { removeContactDetail } from "@/server/contacts/remove-contact-detail";
import { mapActionError } from "../../_shared/map-action-error";
import type { ActionResult } from "../../_shared/action-result";

export async function removeContactDetailAction(input: { detailId: string; contactId: string }): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await removeContactDetail(ctx, { detailId: input.detailId });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/contacts/" + input.contactId);
  return { ok: true };
}
