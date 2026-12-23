import { createHash } from "node:crypto";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { shownText } from "@/lib/live-doc/shown-text";

// Names what a page showed of a document (its JSON), so that it can be told later whether a draft was made from the same. Null for one no page showed, or that is no document.
export function shownFingerprint(shown: string | undefined): string | null {
  if (shown === undefined) return null;
  try {
    const live = JSON.parse(shown) as LiveDocument;
    return createHash("sha256").update(shownText(live)).digest("hex");
  } catch {
    return null;
  }
}
