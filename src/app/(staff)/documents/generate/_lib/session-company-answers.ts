import type { CompanyAnswers } from "@/lib/templates/company-answers/company-answer-types";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { RECORD_CHANGE_MAX_LENGTH } from "@/lib/templates/record-fields/record-change-problem";
import { recordFieldType } from "@/lib/templates/record-fields/record-field-type";

// The company answers that may be kept in the browser tab: who and which fee was picked (ids only). Typed answers are not kept: they may
// hold an ID number or an amount. A changed value of the company record is: it is never one of those, unless an ID number was typed in it. One
// longer than a batch may hold is left out: with it the whole batch could not be read back.
export function sessionCompanyAnswers(answers: CompanyAnswers): CompanyAnswers {
  return Object.fromEntries(
    Object.entries(answers).map(([companyId, own]) => [companyId, Object.fromEntries(Object.entries(own).filter(([key, answer]) => !("text" in answer) || (recordFieldType(key) !== null && answer.text.length <= RECORD_CHANGE_MAX_LENGTH && maskIdText(answer.text) === answer.text)))]),
  );
}
