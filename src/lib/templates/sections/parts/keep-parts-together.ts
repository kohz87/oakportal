// Ids in this order with each part right after the section it belongs to, whatever stood between them: an order kept from before the two were one section may name them apart. The parts of one keep the
// order headOf has them in (head-ids.ts), which is the template's.
export function keepPartsTogether(ids: readonly string[], headOf: ReadonlyMap<string, string>): string[] {
  const parts = (id: string) => [...headOf].flatMap(([one, head]) => (head === id && one !== id && ids.includes(one) ? [one] : []));
  return ids.flatMap((id) => ((headOf.get(id) ?? id) === id ? [id, ...parts(id)] : []));
}
