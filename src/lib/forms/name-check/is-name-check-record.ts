// True for a plain object (not null, not an array): the only shape a stored result or a request body may take.
export function isNameCheckRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
