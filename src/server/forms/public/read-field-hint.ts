import type { RichContent } from "./public-form-view";
import { toRichContent } from "./to-rich-content";

// Static blocks: their subtext is the block body, read by read-info-block.ts, not a hint.
const STATIC_TYPES = new Set(["PARAGRAPH", "HTML", "PAGE_BREAK", "HIDDEN"]);

// The subtext of a question, shown under its label (Oakcloud showed it as the hint).
export function readFieldHint(row: { type: string; subtext: string | null }): RichContent | null {
  if (STATIC_TYPES.has(row.type)) return null;
  return toRichContent(row.subtext);
}
