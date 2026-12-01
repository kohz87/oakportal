"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult, ActionState } from "@/app/(staff)/_shared/action-result";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createAccount } from "@/server/coa/create-account";
import { readAccountForm } from "../_lib/read-account-form";

// Adds an account to the chart.
export async function createAccountAction(_previous: ActionState, formData: FormData): Promise<ActionResult<{ id: string }>> {
  let createdId = "";
  try {
    const ctx = await requireCtx();
    const account = await createAccount(ctx, readAccountForm(formData));
    createdId = account.id;
  } catch (err) {
    return mapActionError(err);
  }
  revalidatePath("/money/coa");
  return { ok: true, id: createdId };
}
