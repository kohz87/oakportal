import type { ActionState } from "../../../_shared/action-result";
import { formSummaryText } from "../../../_shared/form-summary-text";

// The form-level message from the last result, or null. shownKeys are the field keys the form renders itself; the
// messages of any other field are included, so none is lost.
export function formErrorText(state: ActionState, shownKeys: readonly string[]): string | null {
  return formSummaryText(state, shownKeys) || null;
}
