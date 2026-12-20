import { readInputType } from "@/lib/forms/input-type";
import type { AnswerField, ValidatedAnswers } from "./answer-types";

const EMAIL_LABEL = /e-?mail/i;

// The respondent's email: the first short text question that is an email box (its input type is email) or whose label asks for an email.
// Not mapped to a record field. An imported form's email box may have a label such as "Your contact", so the input type counts too.
export function findRespondentEmail(fields: readonly AnswerField[], values: ValidatedAnswers): string | null {
  for (const field of fields) {
    const value = values[field.key];
    const isEmailBox = readInputType(field.inputType) === "email" || EMAIL_LABEL.test(field.label ?? "");
    if (field.type === "SHORT_TEXT" && isEmailBox && typeof value === "string") return value;
  }
  return null;
}
