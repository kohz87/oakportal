import type { CompanyAnswers, CompanyQuestion, CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import { currentCompanyAnswer } from "@/lib/templates/company-answers/current-company-answer";
import { fieldValueProblem } from "@/lib/templates/fields/field-value-problem";

export type CompanyAnswerProblem = { companyId: string; key: string; label: string; message: string };

// The answers as they are sent (only the chosen companies' own, still valid ones), what is wrong with a typed one, and the questions still
// empty, in words. problems name the box they are about: the question itself, or one of a typed person's details.
export function companyAnswerState(
  answers: CompanyAnswers,
  questions: readonly CompanyQuestion[],
  sources: readonly CompanySource[],
  contacts: Readonly<Record<string, { corporate: boolean }>>,
): { payload: CompanyAnswers; problems: CompanyAnswerProblem[]; missing: string[] } {
  const payload: CompanyAnswers = {};
  const problems: CompanyAnswerProblem[] = [];
  const missing: string[] = [];
  for (const source of sources) {
    const sent: CompanyAnswers[string] = {};
    for (const question of questions) {
      const label = question.label + " (" + source.companyName + ")";
      const answer = currentCompanyAnswer(question, source, answers[source.companyId]?.[question.key], contacts);
      if (!answer || "none" in answer || ("text" in answer && answer.text.trim() === "")) {
        missing.push(label);
        continue;
      }
      sent[question.key] = answer;
      if (!("text" in answer)) continue;
      const typed =
        question.type === "fee"
          ? [{ spec: { key: question.key, label: question.label, type: "fee" as const, choices: [], source: "set" as const }, value: answer.text }]
          : question.details.map((spec) => ({ spec, value: answer.details?.[spec.key] ?? "" }));
      for (const { spec, value } of typed) {
        const message = fieldValueProblem(spec, value);
        if (message) problems.push({ companyId: source.companyId, key: spec.key, label: spec.label + " (" + source.companyName + ")", message });
      }
    }
    if (Object.keys(sent).length > 0) payload[source.companyId] = sent;
  }
  return { payload, problems, missing };
}
