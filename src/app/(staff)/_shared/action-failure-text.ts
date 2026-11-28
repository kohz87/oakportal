import type { ActionState } from "./action-result";
import { formSummaryText } from "./form-summary-text";

// The text of a failed result for a toast, or null when it worked (or nothing ran): the summary line, then each field's
// message once ("2 fields need attention: Enter a date. Enter a name."), or the one wrong field's own message.
export function actionFailureText(state: ActionState): string | null {
  if (!state || state.ok) return null;
  return formSummaryText(state, []) || null;
}
