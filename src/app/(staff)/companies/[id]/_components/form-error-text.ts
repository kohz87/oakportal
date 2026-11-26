import type { ActionState } from "../../../_shared/action-result";

// The form-level message from the last result, or null.
export function formErrorText(state: ActionState): string | null {
  return state && !state.ok ? state.error : null;
}
