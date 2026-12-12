// The undo and redo lists of step 3: their type, the empty value and how many edits are kept.
import type { WizardField } from "./wizard-types";

export interface FieldHistory {
  past: WizardField[][];
  future: WizardField[][];
}

export const EMPTY_FIELD_HISTORY: FieldHistory = { past: [], future: [] };
export const FIELD_HISTORY_LIMIT = 100;
