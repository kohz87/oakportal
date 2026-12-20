import { ValidationError } from "@/lib/errors";
import { listBlankConditionAnswers } from "./list-blank-condition-answers";

// Refuses a rule that compares a question with an empty answer, unless the stored rule already did (an imported rule saved
// again with another change is let through). An empty answer would hide or show the question for the wrong people.
export function assertNoNewBlankAnswers(stored: unknown, next: unknown): void {
  const remaining = listBlankConditionAnswers(stored);
  for (const blank of listBlankConditionAnswers(next)) {
    const at = remaining.indexOf(blank);
    if (at >= 0) remaining.splice(at, 1);
    else {
      const message = "Choose or type an answer for every condition.";
      throw new ValidationError(message, { condition: [message] });
    }
  }
}
