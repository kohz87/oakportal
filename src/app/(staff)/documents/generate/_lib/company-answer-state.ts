import type { CompanyAnswers, CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import { peopleForQuestion } from "@/lib/templates/company-answers/people-for-question";
import { currentCompanyAnswer } from "@/lib/templates/company-answers/current-company-answer";
import type { CompanyAsks } from "./batch-asks";
import { fieldValueProblem } from "@/lib/templates/fields/field-value-problem";

export type CompanyAnswerProblem = { companyId: string; question: string; key: string; label: string; message: string };

// The answers as they are sent (only the chosen companies' own, still valid ones), what is wrong with a typed one, and the questions still
// empty, in words. Only what a company's documents ask for counts (asksOf), and an empty one only when it prints. problems name the box they are about: the question itself, or one of a typed person's details.
export function companyAnswerState(
  answers: CompanyAnswers,
  asksOf: (companyId: string) => CompanyAsks,
  sources: readonly CompanySource[],
  contacts: Readonly<Record<string, { corporate: boolean }>>,
): { payload: CompanyAnswers; problems: CompanyAnswerProblem[]; missing: string[] } {
  const payload: CompanyAnswers = {};
  const problems: CompanyAnswerProblem[] = [];
  const missing: string[] = [];
  for (const source of sources) {
    const sent: CompanyAnswers[string] = {};
    const { questions, printed } = asksOf(source.companyId);
    for (const question of questions) {
      const label = question.label + " (" + source.companyName + ")";
      const answer = currentCompanyAnswer(question, source, answers[source.companyId]?.[question.key], contacts);
      if (!answer || "none" in answer || ("text" in answer && answer.text.trim() === "")) {
        const prints = printed.has(question.key) || (question.type === "person" && question.details.some((detail) => printed.has(detail.key)));
        if (prints) missing.push(label);
        continue;
      }
      const details = "text" in answer && question.type === "person" ? Object.entries(answer.details ?? {}).filter(([key]) => question.details.some((detail) => detail.key === key)) : [];
      sent[question.key] = "text" in answer ? { text: answer.text, ...(details.length > 0 ? { details: Object.fromEntries(details) } : {}) } : answer;
      // A pick from a draft that did not say where the person was found: on the list now, or else found with Someone else.
      if ("person" in answer && !answer.origin && question.type === "person") {
        const listed = peopleForQuestion(question, source.people).some((group) => group.people.some((person) => person.key === answer.person));
        sent[question.key] = { ...answer, origin: listed ? "listed" : "other" };
      }
      if (!("text" in answer)) continue;
      const typed =
        question.type === "fee"
          ? [{ spec: { key: question.key, label: question.label, type: "fee" as const, choices: [], source: "set" as const }, value: answer.text }]
          : question.details.map((spec) => ({ spec, value: answer.details?.[spec.key] ?? "" }));
      for (const { spec, value } of typed) {
        const message = fieldValueProblem(spec, value);
        if (message) problems.push({ companyId: source.companyId, question: question.key, key: spec.key, label: spec.label + " (" + source.companyName + ")", message });
      }
    }
    if (Object.keys(sent).length > 0) payload[source.companyId] = sent;
  }
  return { payload, problems, missing };
}
