"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { updateMemberRole } from "@/server/admin-identity/update-member-role";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { readFormText } from "../../../_shared/read-form-text";
import { revalidateUsers } from "./revalidate-users";

export async function updateMemberRoleAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await updateMemberRole(ctx, {
      userId: readFormText(formData, "userId"),
      roleId: readFormText(formData, "roleId"),
    });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateUsers();
  return { ok: true };
}
