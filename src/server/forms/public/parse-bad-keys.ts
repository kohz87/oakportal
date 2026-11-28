// The wrong-question keys from the query string ("a,b"), kept only when they are real questions of the form. Anything
// else in the URL is dropped, so the query can mark a question but never carry text onto the page.
export function parseBadKeys(raw: string | undefined, validKeys: readonly string[]): string[] {
  if (!raw) return [];
  const valid = new Set(validKeys);
  return [...new Set(raw.split(",").filter((key) => valid.has(key)))];
}
