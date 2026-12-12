import { checkNricFin } from "@/lib/crypto/id-number/check-nric-fin";
import { normalizeIdNumber } from "@/lib/crypto/id-number/normalize-id-number";
import { answerLengthLimit } from "./answer-length-limit";
import { answerRequiredMessage } from "./answer-required-message";
import type { AnswerField, AnswerValue } from "./answer-types";
import { isAnswerable } from "./answerable-types";
import { isNricFinLabel } from "./is-nric-fin-label";
import { matchStoredValue } from "./match-stored-value";
import { validateListAnswer } from "./validate-list-answer";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ID_NUMBER = /^[A-Z0-9]{4,20}$/;
const NRIC_FIN_SHAPE = /^[STFGM]\d{7}[A-Z]$/;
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
    const stored = matchStoredValue(text, field.choices);
    return stored !== null ? { value: stored, error: null } : { value: null, error: "Choose one of the options." };
  }
  if (field.isIdNumber) {
    const normalized = normalizeIdNumber(text);
    if (!ID_NUMBER.test(normalized)) return { value: null, error: "Enter a valid ID number." };
    // Only a field that asks for an NRIC or FIN enforces the check letter; passport-only and generic ID fields accept any shape.
    if (isNricFinLabel(field.label, field.key) && NRIC_FIN_SHAPE.test(normalized) && checkNricFin(normalized) === null) {
      return { value: null, error: "This ID number does not look right. Check the digits and the check letter at the end." };
    }
    return { value: normalized, error: null };
  }
  const limit = answerLengthLimit(field);
  if (text.length > limit) return { value: null, error: "Keep this answer under " + limit + " characters." };
  if (EMAIL_LABEL.test(field.label ?? "") && field.type === "SHORT_TEXT" && !EMAIL.test(text)) {
    return { value: null, error: "Enter a valid email address." };
  }
  return { value: text, error: null };
}
