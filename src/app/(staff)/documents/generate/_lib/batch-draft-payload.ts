import type { WizardState } from "./wizard-types";

// What a saved batch draft keeps: the fields the server saves. The search text
// for companies (companyQuery) is not kept.
export function batchDraftPayload(state: WizardState) {
  const { companyQuery: _search, ...kept } = state;
  return { ...kept, steps: 3 as const };
}
