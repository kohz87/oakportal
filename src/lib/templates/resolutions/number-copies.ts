import type { ResolutionItem } from "./resolution-list-schema";

// The same resolutions with a number for each further one from a clause that is in the list already. One that has its number keeps it.
export function numberCopies(items: readonly ResolutionItem[]): ResolutionItem[] {
  const highest = new Map<string, number>();
  for (const item of items) if (item.kind === "PARTIAL" && item.copy) highest.set(item.partialId, Math.max(highest.get(item.partialId) ?? 0, item.copy));
  const first = new Set<string>();
  return items.map((item) => {
    if (item.kind !== "PARTIAL" || item.copy) return item;
    const { partialId } = item;
    if (!first.has(partialId)) {
      first.add(partialId);
      return item;
    }
    const copy = (highest.get(partialId) ?? 1) + 1;
    highest.set(partialId, copy);
    return { ...item, copy };
  });
}
