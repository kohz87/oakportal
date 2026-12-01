// The ticked ids that are still on screen. Ticks never apply to rows that are not shown (after a page, sort or filter change), so a bulk action cannot reach them.
export function pruneSelection(ticked: readonly string[], shown: ReadonlySet<string>): string[] {
  return ticked.filter((id) => shown.has(id));
}
