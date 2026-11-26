// The options of an ENUM parameter, read from its stored validation JSON. Anything else gives no options.
export function enumOptions(validation: unknown): string[] {
  const options = (validation as { options?: unknown } | null)?.options;
  return Array.isArray(options) ? options.filter((option): option is string => typeof option === "string") : [];
}
