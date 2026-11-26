import type { AnswerField } from "./answer-types";

const SHORT_LIMIT = 500;
const LONG_LIMIT = 20000;
const SIGNATURE_LIMIT = 200;

// Most characters a typed answer to this question may have.
export function answerLengthLimit(field: AnswerField): number {
  if (field.type === "LONG_TEXT") return LONG_LIMIT;
  if (field.type === "SIGNATURE") return SIGNATURE_LIMIT;
  return SHORT_LIMIT;
}
