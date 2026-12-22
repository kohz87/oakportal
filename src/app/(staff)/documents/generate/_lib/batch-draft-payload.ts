import type { WizardState } from "./wizard-types";

// What a saved batch draft keeps: the fields the server saves. The search text
// for companies (companyQuery) is not kept.
export function batchDraftPayload(state: WizardState) {
  const { step, templateIds, companyIds, category, query, masterValues, personAnswers, companyAnswers, sectionTicks, people, pickedContacts } = state;
  return { step, templateIds, companyIds, category, query, masterValues, personAnswers, companyAnswers, sectionTicks, people, pickedContacts };
}
