import type { AnswerValue } from "./answer-types";

// True when the answer holds something: text with a visible character, or a non-empty list.
export function hasAnswer(value: AnswerValue | undefined): boolean {
  if (Array.isArray(value)) return value.length > 0;
  return typeof value === "string" && value.trim() !== "";
}
