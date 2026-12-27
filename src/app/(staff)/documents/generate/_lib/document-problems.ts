import { splitCompanyQuestions } from "@/lib/templates/company-answers/split-company-questions";
import { codeProblems } from "./code-problems";
import type { DocumentAt } from "./document-at";
import { documentAsks } from "./document-asks";
import { masterValueProblems } from "./master-value-problems";
import { ownAnswers } from "./own-answers";
import type { OpenedCompany } from "./setup-types";
import type { WizardState } from "./wizard-types";

// What is wrong with the values one document asks, by key: what is typed in the wrong form, what holds a code that would print as it stands, and what the server refuses. Under a list of people the key is the
// list's name; for an answer about one of them see SetupProblem.
export function documentProblems(state: Pick<WizardState, "own" | "masterValues">, company: OpenedCompany, at: DocumentAt): Record<string, string> {
  const one = company.documents.find(({ templateId }) => templateId === at.templateId);
  const asked = one ? splitCompanyQuestions(one.specs).shared.filter(({ key }) => documentAsks(one, key)) : [];
  return {
    ...(one ? codeProblems(one.live.state, company.lists) : {}),
    ...Object.fromEntries(company.problems.flatMap(({ key, message, gone, templateId }) => (key && !gone && (templateId ?? at.templateId) === at.templateId ? [[key, message]] : []))),
    ...masterValueProblems(asked, { ...state.masterValues, ...ownAnswers(state.own, at).masterValues }),
  };
}
