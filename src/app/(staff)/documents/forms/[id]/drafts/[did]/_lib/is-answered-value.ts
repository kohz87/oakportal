import { hasEntryContent } from "@/server/forms/repeat/has-entry-content";

// Whether a draft answer holds something: a list with something in it (a blank entry slot does not count) or a non-blank string.
export function isAnsweredValue(value: unknown): boolean {
  return Array.isArray(value) ? hasEntryContent(value) : typeof value === "string" && value.trim() !== "";
}
