import type { ActionState } from "./action-result";

// The summary line of a failed result, or null when it worked (or nothing ran). When the summary is only the generic
// "Some fields are invalid" and a field message exists, the field message is what the person needs to read.
export function actionFailureText(state: ActionState): string | null {
  if (!state || state.ok) return null;
  const first = Object.values(state.fieldErrors).flat()[0];
  return first && /^(Some (fields|answers)|\d+ fields need attention)/.test(state.error) ? first : state.error;
}
