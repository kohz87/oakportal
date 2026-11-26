"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { renameRole } from "@/server/admin-identity/rename-role";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { readFormText } from "../../../_shared/read-form-text";
import { revalidateRoles } from "./revalidate-roles";

export async function renameRoleAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  try {
    const ctx = await requireCtx();
    await renameRole(ctx, {
      roleId: readFormText(formData, "roleId"),
      name: readFormText(formData, "name"),
    });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateRoles();
  return { ok: true };
}
