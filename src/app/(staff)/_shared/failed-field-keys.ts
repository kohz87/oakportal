import type { FormStateLike } from "./form-state-like";

// Every field key a failed result carries. For forms that render all the field messages themselves, so only the
// summary line ("N fields need attention") is left to show.
export function failedFieldKeys(state: FormStateLike): string[] {
  return state && !state.ok ? Object.keys(state.fieldErrors ?? {}) : [];
}
