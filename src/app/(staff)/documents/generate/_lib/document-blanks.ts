import { findBlanks } from "@/lib/live-doc/find-blanks";
import type { LiveDocument } from "@/lib/live-doc/live-document";

const counted = new WeakMap<LiveDocument, number>();

// How many places of a document have no value yet. Counted once for each state of it, because every document's count is shown at each letter.
export function documentBlanks(live: LiveDocument): number {
  const known = counted.get(live);
  if (known !== undefined) return known;
  const blanks = findBlanks(live).length;
  counted.set(live, blanks);
  return blanks;
}
