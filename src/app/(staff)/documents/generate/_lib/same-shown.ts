import type { LiveDocument } from "@/lib/live-doc/live-document";
import { sameJson } from "@/lib/live-doc/same-json";

// Whether two readings of a document show the same: its words, values, sections and people. Each reading notes anew when and by whom a value was set, which prints nowhere.
export function sameShown(a: LiveDocument, b: LiveDocument): boolean {
  const bare = ({ doc, state }: LiveDocument): unknown => JSON.parse(JSON.stringify({ doc, state }, (key, value: unknown) => ((key === "at" || key === "byId") && (typeof value === "string" || value === null) ? undefined : value)));
  return sameJson(bare(a), bare(b));
}
