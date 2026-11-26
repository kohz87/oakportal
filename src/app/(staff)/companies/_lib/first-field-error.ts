// The first message for any of the given fields, or undefined when none has one.
export function firstFieldError(
  errors: Record<string, string[]> | undefined,
  names: readonly string[],
): string | undefined {
  for (const name of names) {
    const message = errors?.[name]?.[0];
    if (message) return message;
  }
  return undefined;
}
