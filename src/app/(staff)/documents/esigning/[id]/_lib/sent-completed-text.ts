import type { CompletionMailOutcomes } from "./completion-mail-outcomes";

// The one line for "Sent completed documents": the names it reached, or why there are none yet.
export function sentCompletedText(outcomes: CompletionMailOutcomes, pending: boolean): string {
  if (outcomes.sent.length > 0) return outcomes.sent.join(", ");
  if (outcomes.recorded) return "No one";
  if (outcomes.planned === 0) return "No completion emails are planned";
  return pending ? "Being sent" : "Not recorded";
}
