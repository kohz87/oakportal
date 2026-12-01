import { ALL_FIXED_MESSAGE } from "./all-fixed-message";
import type { FormStateLike } from "./form-state-like";
import { formSummaryLines } from "./form-summary-lines";

// The lines for the summary at the top of a form. A failed save always says so: the shared summary lines when there are
// some, otherwise "1 field needs attention" for a single wrong field that the form shows beside its input. A form that
// renders its field messages itself passes their keys as shownKeys so none is said twice.
export function formSummaryTop(state: FormStateLike, shownKeys: readonly string[]): string[] {
  if (!state || state.ok) return [];
  if (state.error === ALL_FIXED_MESSAGE) return [ALL_FIXED_MESSAGE];
  const lines = formSummaryLines(state, shownKeys);
  if (lines.length > 0) return lines;
  const wrong = Object.values(state.fieldErrors ?? {}).filter((messages) => messages.length > 0).length;
  return wrong === 1 ? ["1 field needs attention"] : [];
}
