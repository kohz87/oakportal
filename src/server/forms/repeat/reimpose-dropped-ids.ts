import { isClearedSlot } from "./is-cleared-slot";

// After an out-of-date page was saved: each ID slot that was dropped (marked asked again) and came back blank stays marked, so the person
// is stopped once with a notice; a new ID typed there wins. Never more slots than people (`people`: how many each question's section holds). The next post from the redrawn page may leave it blank. Returns a copy.
export function reimposeDroppedIds(stored: Record<string, unknown>, dropped: Readonly<Record<string, unknown>>, people: Readonly<Record<string, number>>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...stored };
  for (const [key, marked] of Object.entries(dropped)) {
    if (!Array.isArray(marked)) continue;
    const now = Array.isArray(stored[key]) ? (stored[key] as unknown[]) : [];
    out[key] = Array.from({ length: Math.min(Math.max(marked.length, now.length), people[key] ?? 0) }, (_, entry) => {
      const slot = now[entry];
      const blank = slot === undefined || slot === null || (typeof slot === "string" && slot.trim() === "");
      return blank && isClearedSlot(marked[entry]) ? marked[entry] : (slot ?? "");
    });
  }
  return out;
}
