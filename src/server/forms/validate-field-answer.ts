import { normalizeIdNumber } from "@/lib/crypto/id-number/normalize-id-number";
import { answerLengthLimit } from "./answer-length-limit";
import { answerRequiredMessage } from "./answer-required-message";
import type { AnswerField, AnswerValue } from "./answer-types";
import { isAnswerable } from "./answerable-types";
import { validateListAnswer } from "./validate-list-answer";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ID_NUMBER = /^[A-Z0-9]{4,20}$/;
const EMAIL_LABEL = /e-?mail/i;

export interface FieldAnswerResult {
  value: AnswerValue;
  error: string | null;
}

// Checks one answer against its field. Returns the value to keep (normalised) or an error line for the person.
export function validateFieldAnswer(field: AnswerField, raw: unknown): FieldAnswerResult {
  if (!isAnswerable(field.type)) return { value: null, error: null };
  if (field.type === "MULTIPLE_CHOICE" || field.type === "FILE_UPLOAD") return validateListAnswer(field, raw);
  const text = typeof raw === "string" ? raw.trim() : "";
  if (text === "") return { value: null, error: field.isRequired ? answerRequiredMessage(field) : null };
  if (field.type === "SINGLE_CHOICE" || field.type === "DROPDOWN") {
    return field.choices.includes(text) ? { value: text, error: null } : { value: null, error: "Choose one of the options." };
  }
  if (field.isIdNumber) {
    const normalized = normalizeIdNumber(text);
    return ID_NUMBER.test(normalized) ? { value: normalized, error: null } : { value: null, error: "Enter a valid ID number." };
  }
  const limit = answerLengthLimit(field);
  if (text.length > limit) return { value: null, error: "Keep this answer under " + limit + " characters." };
  if (EMAIL_LABEL.test(field.label ?? "") && field.type === "SHORT_TEXT" && !EMAIL.test(text)) {
    return { value: null, error: "Enter a valid email address." };
  }
  return { value: text, error: null };
}
