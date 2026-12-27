import type { DocumentAt } from "./document-at";
import { documentAnswers } from "./document-answers";
import { setOwnAnswer } from "./set-own-answer";
import type { CompanyDefaults } from "./setup-types";
import type { WizardState } from "./wizard-types";
import { withoutKey } from "./without-key";

// The batch with one person's answer to one question of one document (a blank answer removes it), leaving the rest as they were.
export function setPersonAnswer(state: WizardState, at: DocumentAt, one: { section: string; personKey: string; fieldKey: string }, value: string, defaults?: CompanyDefaults): WizardState {
  const about = documentAnswers(state, at, defaults).personAnswers[one.section] ?? {};
  const rest = withoutKey(about[one.personKey] ?? {}, one.fieldKey);
  return { ...state, own: setOwnAnswer(state.own, at, "personAnswers", one.section, { ...about, [one.personKey]: value === "" ? rest : { ...rest, [one.fieldKey]: value } }) };
}
