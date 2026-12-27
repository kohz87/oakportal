import { ownValue } from "@/lib/own-value";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import type { CompanyQuestion } from "@/lib/templates/company-answers/company-answer-types";
import type { PickedAnswer } from "./answer-from-values";
import type { DocumentAt } from "./document-at";
import { ownAnswers } from "./own-answers";
import type { CompanyDefaults } from "./setup-types";
import type { WizardState } from "./wizard-types";

// The people and fees that stand behind a document as it was read, with the values each gave, so that Undo can go back to them.
export function pickedValues(made: LiveState, questions: readonly CompanyQuestion[], state: Pick<WizardState, "own" | "companyAnswers">, at: DocumentAt, defaults: CompanyDefaults["companyAnswers"]): PickedAnswer[] {
  return questions.flatMap((question) => {
    const answer = ownValue(ownAnswers(state.own, at).companyAnswers, question.key) ?? ownValue(state.companyAnswers[at.companyId], question.key) ?? ownValue(defaults, question.key);
    if (!answer || "none" in answer || "text" in answer || !Object.hasOwn(made.fields, question.key)) return [];
    const keys = [question.key, ...(question.type === "person" ? question.details.map((detail) => detail.key) : [])];
    return [{ key: question.key, answer, values: Object.fromEntries(keys.flatMap((key) => (Object.hasOwn(made.fields, key) ? [[key, made.fields[key]!.value]] : []))) }];
  });
}
