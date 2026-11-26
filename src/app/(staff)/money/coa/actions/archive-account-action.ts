"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult, ActionState } from "@/app/(staff)/_shared/action-result";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { readFormText } from "@/app/(staff)/_shared/read-form-text";
import { requireCtx } from "@/lib/auth/require-ctx";
import { deleteAccount } from "@/server/coa/delete-account";

// Soft-deletes an account. The service refuses system accounts and accounts with sub-accounts.
export async function archiveAccountAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await deleteAccount(ctx, { accountId: readFormText(formData, "accountId") });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/money/coa");
  return { ok: true };
}
