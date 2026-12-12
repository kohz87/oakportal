import type { AnswerField } from "./answer-types";
import { answerRequiredMessage } from "./answer-required-message";
import { matchStoredValue } from "./match-stored-value";
import type { FieldAnswerResult } from "./validate-field-answer";

// Checks an answer that is a list of strings (check boxes, file ids): blanks dropped, choices must be on the list.
export function validateListAnswer(field: AnswerField, raw: unknown): FieldAnswerResult {
  const items = Array.isArray(raw)
    ? raw.filter((item): item is string => typeof item === "string" && item.trim() !== "").map((item) => item.trim())
    : [];
  if (items.length === 0) return { value: null, error: field.isRequired ? answerRequiredMessage(field) : null };
  if (field.type !== "MULTIPLE_CHOICE") return { value: items, error: null };
  const stored = items.flatMap((item) => matchStoredValue(item, field.choices) ?? []);
  if (stored.length < items.length) return { value: null, error: "Choose from the list." };
  return { value: stored, error: null };
}
