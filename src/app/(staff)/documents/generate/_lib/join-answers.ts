import type { CompanyAnswers } from "@/lib/templates/company-answers/company-answer-types";

// Two sets of company answers as one. They never hold the same question.
export function joinAnswers(first: CompanyAnswers, second: CompanyAnswers): CompanyAnswers {
  return Object.fromEntries([...new Set([...Object.keys(first), ...Object.keys(second)])].map((companyId) => [companyId, { ...first[companyId], ...second[companyId] }]));
}
