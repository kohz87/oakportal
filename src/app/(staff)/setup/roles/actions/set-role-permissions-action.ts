"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { setRolePermissions } from "@/server/admin-identity/set-role-permissions";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { readFormText } from "../../../_shared/read-form-text";
import { revalidateRoles } from "./revalidate-roles";

// The form posts every checked box as "grants"; the service diffs them against the stored grants.
export async function setRolePermissionsAction(_previous: ActionState, formData: FormData): Promise<ActionResult> {
  const grants = formData.getAll("grants").filter((value): value is string => typeof value === "string");
  try {
    const ctx = await requireCtx();
    await setRolePermissions(ctx, { roleId: readFormText(formData, "roleId"), grants });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateRoles();
  return { ok: true };
}
