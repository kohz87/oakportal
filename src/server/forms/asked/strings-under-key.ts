// Every text found under one question's key, at any depth: its own answer, one answer per entry of a repeating section, or the cell of a list
// row with the same name.
export function stringsUnderKey(value: unknown, key: string, inside = false): string[] {
  if (typeof value === "string") return inside ? [value] : [];
  if (Array.isArray(value)) return value.flatMap((item) => stringsUnderKey(item, key, inside));
  if (value === null || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([name, inner]) => stringsUnderKey(inner, key, inside || name === key));
}
