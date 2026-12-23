import type { CompanyAnswers } from "@/lib/templates/company-answers/company-answer-types";

// The answers with one record value of one company changed for this batch, or, with null, the record's own back. Nothing empty is left behind,
// so a batch changed back counts as unchanged.
export function setRecordChange(answers: CompanyAnswers, at: { companyId: string; key: string }, text: string | null): CompanyAnswers {
  const { [at.companyId]: own = {}, ...others } = answers;
  if (text !== null) return { ...answers, [at.companyId]: { ...own, [at.key]: { text } } };
  const rest = Object.fromEntries(Object.entries(own).filter(([key]) => key !== at.key));
  return Object.keys(rest).length > 0 ? { ...answers, [at.companyId]: rest } : others;
}
