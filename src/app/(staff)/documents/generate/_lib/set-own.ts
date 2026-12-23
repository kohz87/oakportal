import type { CompanyAnswer } from "@/lib/templates/company-answers/company-answer-types";
import { answerHome } from "./answer-home";
import type { DocumentAt } from "./document-at";
import { setOwnAnswer } from "./set-own-answer";
import type { WizardState } from "./wizard-types";

// "Only here" and "Same as the others" of one question: gives the document an answer of its own, starting from the one it has, or takes it away again. shown: the value
// as the document has it, for a record value nobody changed yet.
export function setOwn(state: WizardState, at: DocumentAt, key: string, own: boolean, companyKeys: ReadonlySet<string>, shown: string): WizardState {
  if (!answerHome(state, at, key, companyKeys).company) return { ...state, own: setOwnAnswer(state.own, at, "masterValues", key, own ? (state.masterValues[key] ?? "") : undefined) };
  const nobody: CompanyAnswer = companyKeys.has(key) ? { none: true } : { text: shown };
  return { ...state, own: setOwnAnswer(state.own, at, "companyAnswers", key, own ? (state.companyAnswers[at.companyId]?.[key] ?? nobody) : undefined) };
}
