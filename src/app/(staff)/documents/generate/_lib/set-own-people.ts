import type { DocumentAt } from "./document-at";
import { setOwnAnswer } from "./set-own-answer";
import type { WizardState } from "./wizard-types";

// "Only here" and "Same as the others" of a list of people: this document gets a list of its own, starting from the one it has, or follows the others again.
export function setOwnPeople(state: WizardState, at: DocumentAt, tag: string, own: boolean): WizardState {
  return { ...state, own: setOwnAnswer(state.own, at, "people", tag, own ? [...(state.people[at.companyId]?.[tag] ?? [])] : undefined) };
}
