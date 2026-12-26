import type { DocumentAt } from "./document-at";
import { setSectionTick } from "./set-section-tick";
import type { WizardState } from "./wizard-types";

// The batch without the switches of these sections for one document, those for the whole batch too: the sections are not in its template any more.
export function dropSectionTicks(state: WizardState, { companyId, templateId }: DocumentAt, sectionIds: readonly string[]): WizardState {
  const sectionTicks = sectionIds.reduce((ticks, sectionId) => setSectionTick(setSectionTick(ticks, { templateId, sectionId }, null), { templateId, sectionId, companyId }, null), state.sectionTicks);
  return { ...state, sectionTicks };
}
