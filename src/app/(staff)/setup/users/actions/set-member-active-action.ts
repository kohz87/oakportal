"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { deactivateMember } from "@/server/admin-identity/deactivate-member";
import { reactivateMember } from "@/server/admin-identity/reactivate-member";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { readFormText } from "../../../_shared/read-form-text";
import { revalidateUsers } from "./revalidate-users";

// Suspends (active "false") or reactivates (active "true") one person.
export async function setMemberActiveAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    const input = { userId: readFormText(formData, "userId") };
    if (readFormText(formData, "active") === "true") await reactivateMember(ctx, input);
    else await deactivateMember(ctx, input);
  } catch (err) {
    return mapActionError(err);
  }
  revalidateUsers();
  return { ok: true };
}
