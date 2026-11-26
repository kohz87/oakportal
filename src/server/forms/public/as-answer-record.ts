// A stored answers JSON value as a record. Anything that is not a plain object reads as no answers.
export function asAnswerRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}
