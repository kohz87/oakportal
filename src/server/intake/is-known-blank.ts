// True only for a value that is known to be empty: null, or text that is blank once trimmed. undefined means "not known" and is not blank.
export function isKnownBlank(value: unknown): boolean {
  return value === null || (typeof value === "string" && value.trim() === "");
}
