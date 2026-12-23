import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { readLetter } from "@/lib/templates/letter/read-letter";

// The live text and values of a stored document or version, checked, with only the fonts and sizes that print (read-letter.ts); null for one that is not live (an older document, a Word file).
export function readStoredLive(row: { contentJson: unknown; liveState: unknown }): LiveDocument | null {
  if (row.liveState === null) return null;
  const live = checkLiveJson(row);
  return readLetter(live, live.doc);
}
