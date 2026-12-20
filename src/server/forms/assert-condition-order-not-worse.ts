// A reorder or move is refused only when it newly breaks a question's condition. A form that was already out of order for
// some question is not blamed for it, and a move that fixes one is allowed.
import { ValidationError } from "@/lib/errors";
import { findConditionOrderProblems } from "./rules/find-condition-order-problems";

export function assertConditionOrderNotWorse(
  before: readonly { key: string; position: number; condition: unknown }[],
  after: readonly { key: string; position: number; condition: unknown }[],
): void {
  const earlier = findConditionOrderProblems(before);
  const later = findConditionOrderProblems(after);
  const fieldErrors: Record<string, string[]> = {};
  for (const [key, message] of Object.entries(later)) {
    if (!Object.hasOwn(earlier, key)) fieldErrors[key] = [message];
  }
  if (Object.keys(fieldErrors).length > 0) throw new ValidationError("A condition points at the wrong question.", fieldErrors);
}
