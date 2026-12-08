"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { inviteUser } from "@/server/admin-identity/invite-user";
import type { ActionResult, ActionState } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { readFormText } from "../../../_shared/read-form-text";
import { revalidateUsers } from "./revalidate-users";

// Invites a person. emailSent is false when the invitation was saved but the mail could not go out; emailMaybeSent is set when it may have gone out anyway.
export async function inviteUserAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionResult<{ emailSent: boolean; emailMaybeSent?: boolean }>> {
  let result: { emailSent: boolean; emailMaybeSent?: boolean };
  try {
    const ctx = await requireCtx();
    result = await inviteUser(ctx, {
      name: readFormText(formData, "name"),
      email: readFormText(formData, "email"),
      roleId: readFormText(formData, "roleId"),
    });
  } catch (err) {
    return mapActionError(err);
  }
  revalidateUsers();
  return { ok: true, emailSent: result.emailSent, ...(result.emailMaybeSent ? { emailMaybeSent: true } : {}) };
}
