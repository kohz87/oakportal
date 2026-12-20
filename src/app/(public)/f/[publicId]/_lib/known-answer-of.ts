// The saved answer of a question on another page, in the plain shape the browser's rules read: text, number, yes/no, a list, or null when
// the answer cannot be given to a rule. A choice with Other text or nested picks ({ value, detailText, children }) is its picked value,
// as the server reads it; in a list (a multiple choice, or one slot per entry of a section) each such pick is its value and a stored ID
// number or cleared marker is a blank slot, so the list keeps its places and no ID text reaches the page.
export function knownAnswerOf(value: unknown): unknown {
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
  if (Array.isArray(value)) return value.map((slot) => (Array.isArray(slot) ? knownAnswerOf(slot) : (knownAnswerOf(slot) ?? "")));
  if (value !== null && typeof value === "object" && !("masked" in value) && typeof (value as { value?: unknown }).value === "string") return (value as { value: string }).value;
  return null;
}
