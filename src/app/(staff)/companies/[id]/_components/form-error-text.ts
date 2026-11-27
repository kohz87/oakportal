import type { ActionState } from "../../../_shared/action-result";
import { formSummaryText } from "../../../_shared/form-summary-text";

// The form-level message from the last result, or null. A single wrong field shows only its own message under it.
export function formErrorText(state: ActionState): string | null {
  return formSummaryText(state) || null;
}
