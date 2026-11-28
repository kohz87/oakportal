// Every distinct message for the given fields, joined into one line, or undefined when none has one.
export function allFieldErrors(
  errors: Record<string, string[]> | undefined,
  names: readonly string[],
): string | undefined {
  const messages = new Set(names.flatMap((name) => errors?.[name] ?? []).filter((message) => message !== ""));
  return messages.size > 0 ? [...messages].join(" ") : undefined;
}
