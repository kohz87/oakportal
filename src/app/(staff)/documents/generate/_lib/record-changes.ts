import type { CompanyAnswers } from "@/lib/templates/company-answers/company-answer-types";
import { recordChangeProblem } from "@/lib/templates/record-fields/record-change-problem";
import { recordFieldType } from "@/lib/templates/record-fields/record-field-type";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import type { CompanyAnswerProblem } from "./company-answer-state";
import type { WizardCompany } from "./wizard-types";

// The record values changed by hand, as they are sent, and what is wrong with the others. Only a field in keysOf counts: a change kept for a
// template that was taken out again is not sent. A blank one is no change.
export function recordChanges(answers: CompanyAnswers, companies: readonly WizardCompany[], keysOf: (companyId: string) => ReadonlySet<string>): { payload: CompanyAnswers; problems: CompanyAnswerProblem[] } {
  const payload: CompanyAnswers = {};
  const problems: CompanyAnswerProblem[] = [];
  for (const { id, name } of companies) {
    const keys = keysOf(id);
    for (const [key, answer] of Object.entries(answers[id] ?? {})) {
      if (recordFieldType(key) === null || !keys.has(key) || !("text" in answer) || answer.text.trim() === "") continue;
      const message = recordChangeProblem(key, answer.text);
      if (message) problems.push({ companyId: id, question: key, key, label: ruleFieldLabel(key) + " (" + name + ")", message });
      else payload[id] = { ...payload[id], [key]: { text: answer.text } };
    }
  }
  return { payload, problems };
}
