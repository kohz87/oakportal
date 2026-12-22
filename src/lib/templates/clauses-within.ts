// The standard clauses a template prints with: the ones its text names (keys), and the ones those name, however deep. keysOf holds the names
// each clause's own text uses.
export function clausesWithin(keys: readonly string[], keysOf: ReadonlyMap<string, readonly string[]>): Set<string> {
  const found = new Set<string>();
  const waiting = [...keys];
  for (let key = waiting.pop(); key !== undefined; key = waiting.pop()) {
    if (found.has(key)) continue;
    found.add(key);
    waiting.push(...(keysOf.get(key) ?? []));
  }
  return found;
}
