import type { ChangePasswordState } from "./actions/change-password-action";

export type PasswordBox = "currentPassword" | "newPassword" | "confirm";

// The message to show under each password box: the server's message for that box, unless the person has typed in the
// box since the answer came back (a message about something already changed would only mislead).
export function visiblePasswordErrors(state: ChangePasswordState, edited: readonly PasswordBox[]): Partial<Record<PasswordBox, string>> {
  const shown: Partial<Record<PasswordBox, string>> = {};
  for (const [box, message] of Object.entries(state.fieldErrors ?? {}) as [PasswordBox, string][]) {
    if (message && !edited.includes(box)) shown[box] = message;
  }
  return shown;
}
