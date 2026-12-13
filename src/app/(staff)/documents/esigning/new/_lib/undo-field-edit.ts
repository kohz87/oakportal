// Steps one field edit back. Returns the list to show and the history after the step, or null when there is nothing to undo.
import type { FieldHistory } from "./field-history";
import type { WizardField } from "./wizard-types";

export function undoFieldEdit(history: FieldHistory, current: readonly WizardField[]): { history: FieldHistory; fields: WizardField[] } | null {
  if (history.past.length === 0) return null;
  const previous = history.past[history.past.length - 1];
  return {
    history: { past: history.past.slice(0, -1), future: [[...current], ...history.future] },
    fields: [...previous],
  };
}
