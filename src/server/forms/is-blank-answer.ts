// True for an answer with nothing in it: missing, null, blank text or an empty list.
export function isBlankAnswer(raw: unknown): boolean {
  if (Array.isArray(raw)) return raw.length === 0;
  return raw === undefined || raw === null || (typeof raw === "string" && raw.trim() === "");
}
