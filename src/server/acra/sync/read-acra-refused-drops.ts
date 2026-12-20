export interface AcraRefusedDrop {
  /** The dataset's letter, or null for the whole register. */
  dataset: string | null;
  previous: number;
  kept: number;
}

// The drops saved with a refused run (a stored Json), keeping only well-formed entries; anything else gives an empty list.
// A kept count of 0 is a real drop (a dataset whose rows are all filtered out now).
export function readAcraRefusedDrops(value: unknown): AcraRefusedDrop[] {
  if (!Array.isArray(value)) return [];
  const drops: AcraRefusedDrop[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const { dataset, previous, kept } = item as Record<string, unknown>;
    if (dataset !== null && typeof dataset !== "string") continue;
    if (typeof previous !== "number" || typeof kept !== "number" || !Number.isFinite(previous) || !Number.isFinite(kept) || kept < 0 || previous <= 0) continue;
    drops.push({ dataset, previous, kept });
  }
  return drops;
}
