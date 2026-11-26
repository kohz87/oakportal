"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { deleteRole } from "@/server/admin-identity/delete-role";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { readFormText } from "../../../_shared/read-form-text";
import { revalidateRoles } from "./revalidate-roles";

export async function deleteRoleAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await deleteRole(ctx, { roleId: readFormText(formData, "roleId") });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateRoles();
  return { ok: true };
}
