import type { CompanyAnswer } from "@/lib/templates/company-answers/company-answer-types";
import type { DocumentAt } from "./document-at";
import { ownAnswers } from "./own-answers";
import { setOwnAnswer } from "./set-own-answer";
import type { WizardState } from "./wizard-types";
import { withoutKey } from "./without-key";

// Keeps a company's answer to a question (a person, a fee, a changed record value), for this document only when it has one of its own, else for all of the
// company's. Null takes a changed record value back.
export function putCompanyAnswer(state: WizardState, at: DocumentAt, key: string, answer: CompanyAnswer | null): WizardState {
  if (Object.hasOwn(ownAnswers(state.own, at).companyAnswers ?? {}, key)) return { ...state, own: setOwnAnswer(state.own, at, "companyAnswers", key, answer ?? undefined) };
  const rest = withoutKey(state.companyAnswers[at.companyId] ?? {}, key);
  return { ...state, companyAnswers: { ...state.companyAnswers, [at.companyId]: answer ? { ...rest, [key]: answer } : rest } };
}
