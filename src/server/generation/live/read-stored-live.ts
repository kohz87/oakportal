import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import type { LiveDocument } from "@/lib/live-doc/live-document";

// The live text and values of a stored document or version, checked; null for one that is not live (an older document, a Word file).
export function readStoredLive(row: { contentJson: unknown; liveState: unknown }): LiveDocument | null {
  return row.liveState === null ? null : checkLiveJson(row);
}
