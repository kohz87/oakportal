// Finds the stored choice a typed or posted answer means. An exact match wins. Otherwise a match ignoring the spaces at
// either end returns the stored value as it is stored, so a typed "MB" answers a stored " MB ". Null when nothing matches.
export function matchStoredValue(text: string, choices: readonly string[]): string | null {
  if (choices.includes(text)) return text;
  const wanted = text.trim();
  if (wanted === "") return null;
  return choices.find((choice) => choice.trim() === wanted) ?? null;
}
