import { checkNricFin } from "@/lib/crypto/id-number/check-nric-fin";
import { normalizeIdNumber } from "@/lib/crypto/id-number/normalize-id-number";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { checkFieldAnswer } from "@/lib/forms/checks/check-field-answer";
import type { FieldAnswerContext } from "./field-answer-context";
import { answerLengthLimit } from "./answer-length-limit";
import { answerTypedText } from "./answer-typed-text";
import { answerRequiredMessage } from "./answer-required-message";
import type { AnswerField, AnswerValue } from "./answer-types";
import { isAnswerable } from "./answerable-types";
import { ID_NUMBER_MESSAGE } from "./id-number-messages";
import { isNricFinLabel } from "./is-nric-fin-label";
import { matchStoredValue } from "./match-stored-value";
import { checkChoiceAnswer } from "./choices/check-choice-answer";
import { checkSignatureAnswer } from "./check-signature-answer";
import { validateListAnswer } from "./validate-list-answer";

const ID_NUMBER = /^[A-Z0-9]{4,20}$/;
const NRIC_FIN_SHAPE = /^[STFGM]\d{7}[A-Z]$/;

export interface FieldAnswerResult {
  value: AnswerValue;
  error: string | null;
}

// Checks one answer against its field. Returns the value to keep (normalised) or an error line for the person.
// The context carries the other answers (relative dates look at them), today (Singapore day) and partial (a half-finished save
// asks for nothing, and skips the rules an unfinished answer fails). A stored time ({ time, timezone }) reads like its posted text.
// The rules the question stores (field.validation) are checked by the one shared evaluator, the same code the page's browser
// attributes come from.
export function validateFieldAnswer(field: AnswerField, raw: unknown, context: FieldAnswerContext = {}): FieldAnswerResult {
  if (context.partial === true && field.isRequired) return validateFieldAnswer({ ...field, isRequired: false }, raw, context);
  if (!isAnswerable(field.type)) return { value: null, error: null };
  // Choice questions with their options are checked in Oakcloud's stored shape (Other text, nested picks, option rules, minimum ticks).
  if (field.choiceRules && (field.type === "MULTIPLE_CHOICE" || field.type === "SINGLE_CHOICE" || field.type === "DROPDOWN")) {
    const outcome = checkChoiceAnswer(
      { type: field.type, label: field.label, isRequired: field.isRequired, ...field.choiceRules },
      raw,
      context.answers ?? {},
      context.fields ?? [],
      context.partial === true,
    );
    return { value: outcome.value, error: outcome.error };
  }
  if (field.type === "SIGNATURE") return checkSignatureAnswer(typeof raw === "string" ? raw : "", field.isRequired);
  if (field.type === "MULTIPLE_CHOICE" || field.type === "FILE_UPLOAD") return validateListAnswer(field, raw);
  const text = answerTypedText(field, raw);
  if (text === "") return { value: null, error: field.isRequired ? answerRequiredMessage(field) : null };
  if (field.type === "SINGLE_CHOICE" || field.type === "DROPDOWN") {
    const stored = matchStoredValue(text, field.choices);
    return stored !== null ? { value: stored, error: null } : { value: null, error: "Choose one of the options." };
  }
  if (field.isIdNumber) {
    const normalized = normalizeIdNumber(text);
    if (!ID_NUMBER.test(normalized)) return { value: null, error: ID_NUMBER_MESSAGE.invalid };
    // Only a field that asks for an NRIC or FIN enforces the check letter; passport-only and generic ID fields accept any shape.
    if (isNricFinLabel(field.label, field.key) && NRIC_FIN_SHAPE.test(normalized) && checkNricFin(normalized) === null) {
      return { value: null, error: ID_NUMBER_MESSAGE["check-letter"] };
    }
    return { value: normalized, error: null };
  }
  const limit = answerLengthLimit(field);
  if (text.length > limit && field.validation?.maxLength !== limit) return { value: null, error: "Keep this answer under " + limit + " characters." };
  const error = checkFieldAnswer(
    {
      type: field.type,
      inputType: field.inputType,
      rules: field.validation,
      label: field.label,
      answers: context.answers ?? {},
      today: context.today ?? singaporeDayKey(new Date()),
      partial: context.partial === true,
    },
    text,
  );
  return error === null ? { value: text, error: null } : { value: null, error };
}
