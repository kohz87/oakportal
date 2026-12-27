import { batchDraftPayload } from "./batch-draft-payload";
import type { WizardState } from "./wizard-types";

// A key for "what would be saved": two states with the same key save the same draft. The category and search text are left out,
// so changing a filter or search never makes a draft look unsaved. A look at a document counts (seen). JSON.stringify drops keys set to undefined.
export function batchDraftKey(state: WizardState): string {
  return JSON.stringify({ ...batchDraftPayload(state), category: undefined, query: undefined });
}
