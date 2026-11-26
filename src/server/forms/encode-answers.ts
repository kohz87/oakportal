import { buildIdNumberValue } from "./build-id-number-value";
import type { AnswerField, ValidatedAnswers } from "./answer-types";

// The answers as stored on the submission. ID numbers are stored as { masked, encrypted }, never in clear.
export function encodeAnswers(fields: readonly AnswerField[], values: ValidatedAnswers): Record<string, unknown> {
  const stored: Record<string, unknown> = {};
  for (const field of fields) {
    const value = values[field.key];
    if (value === undefined || value === null) continue;
    stored[field.key] = field.isIdNumber && typeof value === "string" ? buildIdNumberValue(value) : value;
  }
  return stored;
}
