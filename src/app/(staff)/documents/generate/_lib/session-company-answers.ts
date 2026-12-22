import type { CompanyAnswers } from "@/lib/templates/company-answers/company-answer-types";

// The company answers that may be kept in the browser tab: who and which fee was picked (ids only). Typed answers are not kept: they may
// hold an ID number or an amount.
export function sessionCompanyAnswers(answers: CompanyAnswers): CompanyAnswers {
  return Object.fromEntries(
    Object.entries(answers).map(([companyId, own]) => [companyId, Object.fromEntries(Object.entries(own).filter(([, answer]) => !("text" in answer)))]),
  );
}
