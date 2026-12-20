// True for an answer with nothing in it: missing, null, blank text, an empty list. A choice object is blank only without a value.
export function isBlankAnswer(raw: unknown): boolean {
  if (Array.isArray(raw)) return raw.length === 0;
  if (raw && typeof raw === "object" && "value" in raw) return typeof raw.value !== "string" || raw.value.trim() === "";
  return raw === undefined || raw === null || (typeof raw === "string" && raw.trim() === "");
}
