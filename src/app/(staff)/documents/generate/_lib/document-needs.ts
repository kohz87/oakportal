import { wordingNeeds } from "../../_live/_lib/wording-needs";
import type { DocumentAt } from "./document-at";
import { documentProblems } from "./document-problems";
import type { OpenedCompany } from "./setup-types";
import type { WizardState } from "./wizard-types";

// What one document needs that is no orange field in its text, in words and each once: somebody to choose, an answer about a listed person, a resolution without words, and whatever
// else keeps it from being made. A list with nobody in it is named too, though the document can be made without.
export function documentNeeds(state: Pick<WizardState, "own" | "masterValues">, company: OpenedCompany, at: DocumentAt): string[] {
  const one = company.documents.find(({ templateId }) => templateId === at.templateId);
  const told = [
    ...Object.values(documentProblems(state, company, at)),
    ...company.problems.flatMap(({ key, message, gone, templateId }) => (key || gone || (templateId ?? at.templateId) !== at.templateId ? [] : [message])),
  ];
  return [...new Set([...told, ...(one && !one.word ? wordingNeeds(one.live, told) : [])])];
}
