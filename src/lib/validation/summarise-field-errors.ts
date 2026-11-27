// One line for a set of field errors: the distinct messages, first three, joined. Empty input gives the generic line.
export function summariseFieldErrors(fieldErrors: Record<string, string[]>): string {
  const distinct = [...new Set(Object.values(fieldErrors).flat())];
  if (distinct.length === 0) return "Some fields are invalid";
  return distinct.slice(0, 3).join(" ");
}
