// The messages for field keys that start with the prefix.
export function errorsUnder(fieldErrors: Record<string, string[]>, prefix: string): string[] {
  return Object.entries(fieldErrors)
    .filter(([key]) => key.startsWith(prefix))
    .flatMap(([, messages]) => messages);
}
