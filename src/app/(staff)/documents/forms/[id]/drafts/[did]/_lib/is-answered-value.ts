// Whether a draft answer holds something: a non-empty list or a non-blank string.
export function isAnsweredValue(value: unknown): boolean {
  return Array.isArray(value) ? value.length > 0 : typeof value === "string" && value.trim() !== "";
}
