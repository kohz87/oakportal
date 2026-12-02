"use server";

import { redirect } from "next/navigation";
import { readRememberChoice } from "@/lib/auth/read-remember-choice";
import { requireCtx } from "@/lib/auth/require-ctx";
import { setSessionCookie } from "@/lib/auth/set-session-cookie";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError, ValidationError } from "@/lib/errors";
import { blankPasswordErrors } from "./blank-password-errors";
import { changePassword } from "@/server/auth/change-password";

// error is the summary; fieldErrors holds the message for each box that is wrong (currentPassword, newPassword, confirm).
export type ChangePasswordState = { error?: string; fieldErrors?: Partial<Record<"currentPassword" | "newPassword" | "confirm", string>> };

// Changes the password of the signed-in person. Needs the current password.
export async function changePasswordAction(_previous: ChangePasswordState, formData: FormData): Promise<ChangePasswordState> {
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const blanks = blankPasswordErrors({ currentPassword, newPassword, confirm });
  const firstBlank = blanks.currentPassword ?? blanks.newPassword ?? blanks.confirm;
  if (firstBlank) return { error: firstBlank, fieldErrors: blanks };
  if (newPassword !== confirm) return { error: "The two passwords do not match.", fieldErrors: { confirm: "The two passwords do not match." } };

  let ctx: Ctx | null = null;
  try {
    ctx = await requireCtx({ allowPasswordChange: true });
  } catch (err) {
    if (!(err instanceof PermissionError)) throw err;
  }
  if (!ctx) redirect("/login?next=" + encodeURIComponent("/change-password"));

  try {
    const remember = await readRememberChoice();
    const { token } = await changePassword(ctx, { currentPassword, newPassword }, { remember });
    // The new session keeps the choice made at sign-in: no "Keep me signed in" means a browser-session cookie.
    await setSessionCookie(token, remember);
  } catch (err) {
    if (err instanceof ValidationError) {
      const current = err.fieldErrors.currentPassword?.[0] ? err.message : undefined;
      const next = err.fieldErrors.newPassword?.[0];
      if (current || next) return { error: current ?? next, fieldErrors: { ...(current ? { currentPassword: current } : {}), ...(next ? { newPassword: next } : {}) } };
      return { error: err.message };
    }
    throw err;
  }
  redirect("/");
}
