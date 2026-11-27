import type { ActionResult } from "./action-result";

// Every message a failed form result carries: the summary line first, then one line per field error. A message that
// is already said (the summary is often the first field message) shows once.
export function failureMessages(state: ActionResult<object> | null | undefined): string[] {
  if (!state || state.ok) return [];
  const lines = [state.error, ...Object.values(state.fieldErrors).flat()];
  const covered = Object.keys(state.fieldErrors).length > 0 && /^Some (fields|answers)/.test(state.error);
  return [...new Set(covered ? lines.slice(1) : lines)];
}
