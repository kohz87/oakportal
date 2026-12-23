import type { CompanyAnswers } from "@/lib/templates/company-answers/company-answer-types";
import type { OakDocPersonAnswers } from "@/lib/templates/oak-doc/person-field-types";
import type { OwnDocumentAnswers } from "./own-answers-schema";
import type { SetupProblem } from "./tell-problem";

// One company's part of a batch's answers. own: those for one document only, by template.
export type SettledAnswers = { companyAnswers: CompanyAnswers[string]; people: Record<string, string[]>; personAnswers: OakDocPersonAnswers; own: Record<string, OwnDocumentAnswers> };

// The answers without the people and fees that are gone: such a question is left without an answer on purpose, so no default takes its place unseen. The
// page has told who is gone.
export function settleAnswers(answers: SettledAnswers, problems: readonly SetupProblem[]): SettledAnswers {
  const gone = problems.filter((problem) => problem.gone);
  const picked = (own: CompanyAnswers[string], templateId?: string) =>
    Object.fromEntries(Object.entries(own).map(([key, answer]) => [key, gone.some((one) => one.key === key && !one.person && one.templateId === templateId) ? { none: true as const } : answer]));
  const listed = (people: Record<string, string[]>, templateId?: string) =>
    Object.fromEntries(Object.entries(people).map(([tag, keys]) => [tag, keys.filter((person) => !gone.some((one) => one.key === tag && one.person === person && one.templateId === templateId))]));
  return {
    ...answers,
    companyAnswers: picked(answers.companyAnswers),
    people: listed(answers.people),
    own: Object.fromEntries(
      Object.entries(answers.own).map(([templateId, own]) => [
        templateId,
        { ...own, ...(own.companyAnswers ? { companyAnswers: picked(own.companyAnswers, templateId) } : {}), ...(own.people ? { people: listed(own.people, templateId) } : {}) },
      ]),
    ),
  };
}
