import { listSignatureNodes } from "@/lib/live-doc/list-signature-nodes";
import { blockText } from "@/lib/templates/block-text";
import { fieldLabel } from "@/lib/labels/field-label";
import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import { PLACEHOLDER_CATALOGUE } from "@/lib/templates/placeholder-catalogue";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

const MAX_LENGTH = 60;

// The start of a part's text in one line, with each field by its name: "That new director be appointed a director of the Company…". Lines
// that only steer the printing, such as a repeat, are passed over, and so is a heading that says the part's name again. A part with nothing but
// a place to sign says so.
export function piecePreview(blocks: readonly TiptapNode[], title = ""): string {
  const named = (_token: string, key: string) => (PLACEHOLDER_CATALOGUE.find((entry) => entry.key === key)?.label ?? fieldLabel(key)).toLowerCase();
  const lines = blocks.map((block) => blockText(block).replace(FIELD_TOKEN, named).replace(/\{\{[^{}]*\}\}|\uFFFC/g, "").replace(/\s+/g, " ").trim());
  const written = lines.filter((one) => one !== "");
  const line = written.find((one) => one.toLowerCase() !== title.trim().toLowerCase()) ?? (blocks.some((block) => listSignatureNodes(block).length > 0) ? "A signature block" : (written[0] ?? ""));
  if (line.length <= MAX_LENGTH) return line;
  // Cut at a word, and never inside an emoji.
  return line.slice(0, MAX_LENGTH + 1).replace(/\s+\S*$/, "").slice(0, MAX_LENGTH).replace(/[\uD800-\uDBFF]$/, "") + "…";
}
