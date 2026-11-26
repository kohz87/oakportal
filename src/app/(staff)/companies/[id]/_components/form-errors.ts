import type { ActionState } from "../actions/action-result";

// Field messages from the last form result, keyed by field name.
export function formErrors(state: ActionState): Record<string, string[]> {
  return state && !state.ok ? state.fieldErrors : {};
}
