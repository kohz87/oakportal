import type { AnswerValue, FieldCondition } from "./answer-types";

// A field with a condition shows only when the named earlier answer equals the given value.
export function isFieldVisible(condition: FieldCondition | null, values: Record<string, AnswerValue>): boolean {
  if (!condition) return true;
  const answer = values[condition.fieldKey];
  if (Array.isArray(answer)) return answer.includes(condition.equals);
  return answer === condition.equals;
}
