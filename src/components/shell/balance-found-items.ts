import type { SearchExtraItem } from "./types";

/**
 * At most `room` of the found items, taking one from each kind in turn (a kind is the part of the id before the first dash), so
 * documents and forms still show when clients and people already match plenty. The result keeps the kinds in the order they came in.
 */
export function balanceFoundItems(found: readonly SearchExtraItem[], room: number): SearchExtraItem[] {
  const groups = new Map<string, SearchExtraItem[]>();
  for (const item of found) {
    const kind = item.id.split("-")[0] ?? "";
    groups.set(kind, [...(groups.get(kind) ?? []), item]);
  }
  const taken = new Map<string, SearchExtraItem[]>([...groups.keys()].map((kind) => [kind, []]));
  let left = Math.max(room, 0);
  for (let round = 0; left > 0; round += 1) {
    let any = false;
    for (const [kind, items] of groups) {
      const item = items[round];
      if (item && left > 0) {
        taken.get(kind)?.push(item);
        left -= 1;
        any = true;
      }
    }
    if (!any) break;
  }
  return [...taken.values()].flat();
}
