import type { AddedSection } from "@/lib/templates/sections/document-sections-schema";
import type { DocumentAt } from "./document-at";
import { orderWithMissing } from "./order-with-missing";
import { ownAnswers } from "./own-answers";
import { setOwnDocument } from "./set-own-document";
import type { WizardState } from "./wizard-types";

// The batch with new sections in one document, in this order of all its sections. here: those its page shows now; any other of its own cannot be put in now, and keeps its place.
export function putAdded(state: WizardState, at: DocumentAt, added: readonly AddedSection[], order: readonly string[], here: readonly string[]): WizardState {
  const mine = ownAnswers(state.own, at);
  return { ...state, own: setOwnDocument(state.own, at, { ...mine, sections: { order: orderWithMissing(mine.sections?.order ?? [], here, order), added: [...(mine.sections?.added ?? []), ...added] } }) };
}
