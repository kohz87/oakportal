import type { TableCounts } from "../context/types";

// Adds one row's original Oakcloud deletion time to the table's recycle-bin counts (S3).
export function noteBinned(counts: TableCounts, original: Date): void {
  const iso = original.toISOString();
  const b = counts.binned;
  if (b === undefined) {
    counts.binned = { count: 1, earliest: iso, latest: iso };
    return;
  }
  b.count += 1;
  if (iso < b.earliest) b.earliest = iso;
  if (iso > b.latest) b.latest = iso;
}
