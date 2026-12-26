// Ids in the order somebody gave them (order). One the order does not name, because it came later, stays after the one it stood after; one that is not there any more is passed over.
export function arrangeIds(ids: readonly string[], order: readonly string[]): string[] {
  const there = new Set(ids);
  const out = [...new Set(order)].filter((id) => there.has(id));
  const placed = new Set(out);
  for (const [at, id] of ids.entries()) {
    if (placed.has(id)) continue;
    out.splice(at === 0 ? 0 : out.indexOf(ids[at - 1]!) + 1, 0, id);
    placed.add(id);
  }
  return out;
}
