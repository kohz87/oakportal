import type { AnswerField, ValidatedAnswers } from "./answer-types";

const EMAIL_LABEL = /e-?mail/i;

// The respondent's email: the first short text question whose label asks for an email. Not mapped to a record field.
export function findRespondentEmail(fields: readonly AnswerField[], values: ValidatedAnswers): string | null {
  for (const field of fields) {
    const value = values[field.key];
    if (field.type === "SHORT_TEXT" && EMAIL_LABEL.test(field.label ?? "") && typeof value === "string") return value;
  }
  return null;
}
