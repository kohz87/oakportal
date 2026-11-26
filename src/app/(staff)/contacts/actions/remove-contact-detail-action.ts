"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { removeContactDetail } from "@/server/contacts/remove-contact-detail";
import { actionErrorOf } from "./action-error";
import type { ActionResult } from "./action-result";

export async function removeContactDetailAction(input: { detailId: string; contactId: string }): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await removeContactDetail(ctx, { detailId: input.detailId });
  } catch (err) {
    return actionErrorOf(err);
  }
  revalidatePath("/contacts/" + input.contactId);
  return { ok: true };
}
