"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { createRole } from "@/server/admin-identity/create-role";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { readFormText } from "../../../_shared/read-form-text";
import { revalidateRoles } from "./revalidate-roles";

// Creates an empty custom role; the caller opens it to set its permissions.
export async function createRoleAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionResult<{ roleId: string }>> {
  let roleId: string;
  try {
    const ctx = await requireCtx();
    ({ roleId } = await createRole(ctx, {
      name: readFormText(formData, "name"),
      description: readFormText(formData, "description"),
    }));
  } catch (err) {
    return mapActionError(err);
  }
  revalidateRoles();
  return { ok: true, roleId };
}
