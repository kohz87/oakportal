import type { CompanyQuestion, StoredCompanyAnswer } from "@/lib/templates/company-answers/company-answer-types";
import { questionsInUse } from "@/lib/templates/company-answers/questions-in-use";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";

type Answers = Record<string, Record<string, StoredCompanyAnswer>>;

// The person and fee answers, and the changed record values, that at least one of the company's documents asks for. The rest are not kept, so nobody a left-out section
// names is read or counted.
export function keepAskedAnswers(answers: Answers, questions: readonly CompanyQuestion[], documents: readonly { companyId: string; asked: readonly string[] }[]): Answers {
  return Object.fromEntries(
    Object.entries(answers).flatMap(([companyId, own]) => {
      const asked = new Set(documents.filter((document) => document.companyId === companyId).flatMap((document) => document.asked));
      const kept = questionsInUse(questions, asked).flatMap(({ key }) => (Object.hasOwn(own, key) ? [[key, own[key]!] as const] : []));
      const changed = Object.entries(own).filter(([key]) => isCompanyDerivedKey(key) && asked.has(key));
      return kept.length + changed.length > 0 ? [[companyId, Object.fromEntries([...kept, ...changed])]] : [];
    }),
  );
}
