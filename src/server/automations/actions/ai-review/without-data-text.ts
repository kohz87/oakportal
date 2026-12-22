// A copy of a stored answer with every image or file data string (a drawn signature) replaced by "Provided", however deep it sits,
// so the response page's wording can be built from it without printing binary text.
export function withoutDataText(value: unknown): unknown {
  if (typeof value === "string") return value.trimStart().startsWith("data:") ? "Provided" : value;
  if (Array.isArray(value)) return value.map(withoutDataText);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, withoutDataText(inner)]));
  return value;
}
