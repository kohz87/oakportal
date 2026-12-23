import type { LiveDocument } from "@/lib/live-doc/live-document";
import { shownText } from "@/lib/live-doc/shown-text";

// Whether two readings of a document show the same: its words, values, sections and people.
export function sameShown(a: LiveDocument, b: LiveDocument): boolean {
  return shownText(a) === shownText(b);
}
