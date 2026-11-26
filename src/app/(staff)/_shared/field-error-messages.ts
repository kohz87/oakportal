import type { ActionResult } from "./action-result";

// Every message a failed form result carries: the summary line first, then one line per field error.
export function failureMessages(state: ActionResult<object> | null | undefined): string[] {
  if (!state || state.ok) return [];
  return [state.error, ...Object.values(state.fieldErrors).flat()];
}
