export function requireId(map: ReadonlyMap<string, string>, key: string, kind: string): string {
  const id = map.get(key);
  if (!id) throw new Error(`Seed bug: no ${kind} id for "${key}"`);
  return id;
}
