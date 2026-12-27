import type { CompanyAnswers } from "@/lib/templates/company-answers/company-answer-types";
import type { OakDocPersonAnswers } from "@/lib/templates/oak-doc/person-field-types";
import type { DocumentAt } from "./document-at";
import { ownAnswers } from "./own-answers";
import type { CompanyDefaults } from "./setup-types";
import type { WizardState } from "./wizard-types";

export type DocumentAnswers = { masterValues: Record<string, string>; companyAnswers: CompanyAnswers[string]; people: Record<string, string[]>; personAnswers: OakDocPersonAnswers };

// The answers one document is made from: its own, and where it has none the default from the company's records, which the server fills in for every document of the
// company (defaults: of the last reading; without it, only what was chosen).
export function documentAnswers(state: Pick<WizardState, "own" | "masterValues" | "companyAnswers" | "people" | "personAnswers">, at: DocumentAt, defaults?: CompanyDefaults): DocumentAnswers {
  const own = ownAnswers(state.own, at);
  const about = { ...defaults?.personAnswers, ...state.personAnswers[at.companyId] };
  return {
    masterValues: { ...state.masterValues, ...own.masterValues },
    companyAnswers: { ...defaults?.companyAnswers, ...state.companyAnswers[at.companyId], ...own.companyAnswers },
    people: { ...defaults?.people, ...state.people[at.companyId], ...own.people },
    personAnswers: { ...about, ...Object.fromEntries(Object.entries(own.personAnswers ?? {}).map(([tag, people]) => [tag, { ...about[tag], ...people }])) },
  };
}
