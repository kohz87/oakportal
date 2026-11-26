// The messages for field keys that no prefix covers, so they can be listed at the top of the form.
export function unmatchedErrorLines(fieldErrors: Record<string, string[]>, prefixes: readonly string[]): string[] {
  return Object.entries(fieldErrors)
    .filter(([key]) => !prefixes.some((prefix) => key.startsWith(prefix)))
    .flatMap(([, messages]) => messages);
}
