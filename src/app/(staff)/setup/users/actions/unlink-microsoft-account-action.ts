"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { unlinkMicrosoftAccount } from "@/server/admin-identity/unlink-microsoft-account";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { readFormText } from "../../../_shared/read-form-text";
import { revalidateUsers } from "./revalidate-users";

// Forgets the Microsoft account stored for one person; their next Microsoft sign-in links again.
export async function unlinkMicrosoftAccountAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await unlinkMicrosoftAccount(ctx, { userId: readFormText(formData, "userId") });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateUsers();
  return { ok: true };
}
