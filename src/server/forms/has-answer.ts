import type { AnswerValue } from "./answer-types";
import { hasEntryContent } from "./repeat/has-entry-content";

// True when the answer holds something: text with a visible character, a list with something in it, or a choice with its
// Other text or nested picks (an object with a value). A repeating section's list holds a slot per entry, so a blank added
// entry ("", []) is not an answer.
export function hasAnswer(value: AnswerValue | undefined): boolean {
  if (Array.isArray(value)) return hasEntryContent(value);
  if (value && typeof value === "object") return typeof value.value === "string" && value.value.trim() !== "";
  return typeof value === "string" && value.trim() !== "";
}
