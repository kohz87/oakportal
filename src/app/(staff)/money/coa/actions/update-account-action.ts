"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult, ActionState } from "@/app/(staff)/_shared/action-result";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { readFormText } from "@/app/(staff)/_shared/read-form-text";
import { requireCtx } from "@/lib/auth/require-ctx";
import { updateAccount } from "@/server/coa/update-account";
import { readAccountForm } from "../_lib/read-account-form";

// Changes an account. Companies are fixed once an account exists.
export async function updateAccountAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await updateAccount(ctx, { accountId: readFormText(formData, "accountId"), ...readAccountForm(formData) });
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/money/coa");
  return { ok: true };
}
