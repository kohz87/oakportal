export interface SeenColumns {
  /** The column keys drawn last, joined by spaces; empty when none were. */
  keys: string;
  /** The keys that appeared after the first draw and are still there. */
  added: readonly string[];
}

/**
 * Remembers which columns the person ticked since the table first showed, so fitting does not hide them straight away. Until the
 * table has settled, a change is the saved choice being read back (useColumnVisibility draws the defaults first), not a tick.
 */
export function trackAddedColumns(seen: SeenColumns, keys: string, settled: boolean): SeenColumns {
  const now = keys.split(" ");
  const before = seen.keys.split(" ");
  const fresh = settled && seen.keys ? now.filter((key) => !before.includes(key)) : [];
  return { keys, added: [...seen.added.filter((key) => now.includes(key)), ...fresh] };
}
