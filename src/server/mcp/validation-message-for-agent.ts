import type { ValidationError } from "@/lib/errors";

// What an agent reads for a failed input: the one wrong field with its message, or the count followed by each wrong
// field and its message (at most ten). A validation error with no field messages keeps its own text.
export function validationMessageForAgent(err: ValidationError): string {
  const entries = Object.entries(err.fieldErrors)
    .filter(([, messages]) => messages.length > 0)
    .slice(0, 10)
    .map(([key, messages]) => key + ": " + [...new Set(messages)].join(" "));
  if (entries.length === 0) return err.message;
  // One field whose messages already include the error text (the error text is the first message) is not repeated.
  const covered = entries.length === 1 && entries[0]!.includes(err.message);
  return covered ? entries[0]! : err.message + " " + entries.join(" ");
}
