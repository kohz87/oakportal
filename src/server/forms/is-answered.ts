import type { AnswerValue } from "./answer-types";
import { hasAnswer } from "./has-answer";

// True when a stored draft answer holds something. A stored ID number (an object) counts as answered.
export function isAnswered(value: unknown): boolean {
  if (value && typeof value === "object" && !Array.isArray(value)) return true;
  return hasAnswer(value as AnswerValue | undefined);
}
