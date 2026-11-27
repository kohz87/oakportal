import type { PurgeCounts, PurgeStep } from "./purge-types";

// Adds what one step touched to the running counts. Cleared links are one number; deletes are kept per table.
export function purgeAddCount(counts: PurgeCounts, step: PurgeStep, n: number): void {
  if (step.kind === "clear") {
    counts.cleared += n;
    return;
  }
  const found = counts.deleted.find((d) => d.table === step.table);
  if (found) found.count += n;
  else counts.deleted.push({ table: step.table, count: n });
}
