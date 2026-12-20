import { ValidationError } from "@/lib/errors";
import { findConditionOrderProblems } from "./rules/find-condition-order-problems";

export interface ConditionOrderField {
  key: string;
  position: number;
  condition: unknown;
}

// A question can only be shown or hidden by an answer given above it. A rule (simple or group) that points at a missing
// question, at one that comes later, or at itself would hide the question for good, so it is refused.
export function assertConditionOrder(fields: readonly ConditionOrderField[]): void {
  const problems = findConditionOrderProblems(fields);
  const keys = Object.keys(problems);
  if (keys.length === 0) return;
  throw new ValidationError("A condition points at the wrong question.", Object.fromEntries(keys.map((key) => [key, [problems[key]]])));
}
