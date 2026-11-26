import type { AnswerField } from "./answer-types";

// The line shown when a required question has no answer.
export function answerRequiredMessage(field: AnswerField): string {
  return field.type === "SIGNATURE" ? "Sign to continue." : "This question is required.";
}
