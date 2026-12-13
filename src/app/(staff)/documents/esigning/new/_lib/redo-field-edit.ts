// Steps one undone field edit forward again. Returns the list to show and the history after the step, or null when there is nothing to redo.
import type { FieldHistory } from "./field-history";
import type { WizardField } from "./wizard-types";

export function redoFieldEdit(history: FieldHistory, current: readonly WizardField[]): { history: FieldHistory; fields: WizardField[] } | null {
  if (history.future.length === 0) return null;
  const [next, ...later] = history.future;
  return {
    history: { past: [...history.past, [...current]], future: later },
    fields: [...next],
  };
}
