// Column counts for a row of tiles so that the rows fill evenly: no lone tile on the last row.
export interface StatColumns {
  cols: number;
  /** Columns the last tile spans: more than 1 only when no count avoids a lone last tile. */
  span: number;
}

export function statColumns(count: number, max: number): StatColumns {
  const cap = Math.max(1, Math.floor(max));
  if (count <= cap) return { cols: Math.max(1, count), span: 1 };
  // A count that divides the tiles exactly (and keeps at least half the room), then one whose last row is at least half full.
  for (let c = cap; c >= Math.ceil(cap / 2) && c >= 2; c -= 1) {
    if (count % c === 0) return { cols: c, span: 1 };
  }
  for (let c = cap; c >= 2; c -= 1) {
    if (count % c >= 2 && (count % c) * 2 >= c) return { cols: c, span: 1 };
  }
  return { cols: cap, span: cap > 1 && count % cap === 1 ? cap : 1 };
}
