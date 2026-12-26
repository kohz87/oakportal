import { isAddedSection } from "@/lib/templates/sections/is-added-section";
import type { DocumentAt } from "./document-at";
import { dropSectionTicks } from "./drop-section-ticks";
import { ownAnswers } from "./own-answers";
import { setOwnDocument } from "./set-own-document";
import type { WizardState } from "./wizard-types";

// The batch with one section left out of one document: one that was added to it leaves its list, and the switch of one its template does not have any more goes.
export function leaveOutSection(state: WizardState, at: DocumentAt, sectionId: string): WizardState {
  if (!isAddedSection(sectionId)) return dropSectionTicks(state, at, [sectionId]);
  const mine = ownAnswers(state.own, at);
  return mine.sections ? { ...state, own: setOwnDocument(state.own, at, { ...mine, sections: { ...mine.sections, order: mine.sections.order.filter((id) => id !== sectionId) } }) } : state;
}
