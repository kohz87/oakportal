import type { WizardState } from "./wizard-types";
import { defaultWording } from "./default-wording";

// Fills the subject and message of the delivery step from the first document, only where they are blank, so a draft's own wording is kept.
// Returns the same object when neither was blank.
export function withDefaultWording(state: WizardState): WizardState {
  const wording = defaultWording(state);
  const subject = state.delivery.subject.trim() === "" ? wording.subject : state.delivery.subject;
  const message = state.delivery.message.trim() === "" ? wording.message : state.delivery.message;
  if (subject === state.delivery.subject && message === state.delivery.message) return state;
  return { ...state, delivery: { ...state.delivery, subject, message } };
}
