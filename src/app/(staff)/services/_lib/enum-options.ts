// The ENUM choices of a parameter live in its validation JSON as { options: [...] }.
export function enumOptions(validation: unknown): string[] {
  if (typeof validation !== "object" || validation === null) return [];
  const options = (validation as { options?: unknown }).options;
  return Array.isArray(options) ? options.filter((option): option is string => typeof option === "string") : [];
}
