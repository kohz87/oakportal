// True when an entry slot holds non-blank content (visible text, number, true, object, or array with content).
export function hasEntryContent(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value === "boolean") return value;
  if (Array.isArray(value)) return value.some(hasEntryContent);
  return typeof value === "object";
}
