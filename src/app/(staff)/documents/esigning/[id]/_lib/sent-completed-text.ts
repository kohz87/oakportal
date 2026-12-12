import type { CompletionMailOutcomes } from "./completion-mail-outcomes";

// The one line for "Sent completed documents": the names it reached, or why there are none yet.
export function sentCompletedText(outcomes: CompletionMailOutcomes, pending: boolean): string {
  if (outcomes.sent.length > 0) return outcomes.sent.join(", ");
  if (outcomes.recorded) return "No one";
  // The sender's own copy may still be on its way when nobody else is planned.
  if (pending) return "Being sent";
  return outcomes.planned === 0 ? "No completion emails are planned for signers or people in CC" : "Not recorded";
}
