// Adds one finished field edit to the history: the list as it was goes on the undo list, and a new edit clears the redo list.
import { FIELD_HISTORY_LIMIT, type FieldHistory } from "./field-history";
import type { WizardField } from "./wizard-types";

export function recordFieldEdit(history: FieldHistory, before: readonly WizardField[], after: readonly WizardField[]): FieldHistory {
  if (JSON.stringify(before) === JSON.stringify(after)) return history;
  return { past: [...history.past, [...before]].slice(-FIELD_HISTORY_LIMIT), future: [] };
}
