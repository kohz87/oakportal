import type { CompanyAnswers, CompanyQuestion, CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import { defaultCompanyAnswer } from "@/lib/templates/company-answers/default-company-answer";

// The answers with a default filled in for each question that has none yet. An answer already there, even "nothing on purpose", is kept.
// Gives back the same object when nothing was filled.
export function withDefaultAnswers(answers: CompanyAnswers, questions: readonly CompanyQuestion[], sources: readonly CompanySource[]): CompanyAnswers {
  let next = answers;
  for (const source of sources) {
    for (const question of questions) {
      if (next[source.companyId]?.[question.key] !== undefined) continue;
      const answer = defaultCompanyAnswer(question, source);
      if (answer) next = { ...next, [source.companyId]: { ...next[source.companyId], [question.key]: answer } };
    }
  }
  return next;
}
