import type { ChangePasswordState } from "./change-password-action";

// The boxes left empty, each with its own plain message, so the form shows them under the boxes (not the browser's pop-up).
export function blankPasswordErrors(values: { currentPassword: string; newPassword: string; confirm: string }): NonNullable<ChangePasswordState["fieldErrors"]> {
  return {
    ...(values.currentPassword === "" ? { currentPassword: "Enter your current password." } : {}),
    ...(values.newPassword === "" ? { newPassword: "Choose a new password." } : {}),
    ...(values.confirm === "" ? { confirm: "Type the new password again." } : {}),
  };
}
