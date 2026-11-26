"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { removeMember } from "@/server/admin-identity/remove-member";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { readFormText } from "../../../_shared/read-form-text";
import { revalidateUsers } from "./revalidate-users";

export async function removeMemberAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await removeMember(ctx, { userId: readFormText(formData, "userId") });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateUsers();
  return { ok: true };
}
