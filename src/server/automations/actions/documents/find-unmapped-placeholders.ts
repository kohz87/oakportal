// The placeholder keys a template needs that no source is set for. Keys the company fills in are never listed (they fill themselves).
// Pure: the enable check, the run and the step editor all use it.
export function findUnmappedPlaceholders(neededKeys: readonly string[], mappedKeys: readonly string[]): string[] {
  const mapped = new Set(mappedKeys);
  return [...new Set(neededKeys)].filter((key) => !mapped.has(key));
}
