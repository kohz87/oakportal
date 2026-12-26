import { blockText } from "@/lib/templates/block-text";
import { fieldPlaceholder } from "@/lib/templates/field-look/field-placeholder";
import { EACH_CLOSE_LINE, EACH_OPEN_LINE, FIELD_TOKEN, PARTIAL_LINE } from "@/lib/templates/placeholder-token";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { OAK_SIGNATURE } from "./oak-node-schemas";
import { trimTitle } from "./trim-title";

const MAX = 60;
// "Dated {{resolution.date}}", "Date: ______", "Dated this day".
const DATE_LINE = /^dated?\s*:?\s*((this|on|the|day|of|today)\b\s*|\{\{[^}]*\}\}[\s,.]*|[_.…\d/-]+\s*)*$/i;

// A name for text that came without one: what a line for the date or the signatures is, else its first words, cut between two words. Empty when it says nothing by itself.
export function titleOfText(blocks: readonly TiptapNode[]): string {
  const lines = blocks.map((block) => blockText(block).trim()).filter((line) => line !== "" && ![PARTIAL_LINE, EACH_OPEN_LINE, EACH_CLOSE_LINE].some((mark) => mark.test(line)));
  const [first = ""] = lines;
  if (lines.length === 0 && blocks.some((block) => block.type === OAK_SIGNATURE)) return "Signatures";
  if (lines.length === 1 && DATE_LINE.test(first)) return "Date line";
  if (lines.length === 1 && /signature page/i.test(first)) return "Signature page note";
  const title = trimTitle((first.split("\n")[0] ?? "").replace(FIELD_TOKEN, (_token, key: string) => fieldPlaceholder(key, null)));
  if (title.length <= MAX) return title;
  const end = title.lastIndexOf(" ", MAX);
  return trimTitle(title.slice(0, end > 0 ? end : MAX).replace(/[\uD800-\uDBFF]$/, "").replace(/[\s,;:–-]+$/, ""));
}
