import type { LiveDocument } from "@/lib/live-doc/live-document";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";

const known = new WeakMap<LiveDocument, string>();

// What a document prints, to compare. A document never changes (each edit makes a new one), so its text is worked out once.
export function printedText(live: LiveDocument): string {
  const text = known.get(live) ?? renderLiveHtml(live);
  known.set(live, text);
  return text;
}
