import { blockText } from "@/lib/templates/block-text";
import { isBlankBlock } from "@/lib/templates/is-blank-block";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

const MAX_HEADING = 200;

// The text of a numbered section of a template as the library keeps it: its heading beside the wording (new-library-section.ts says why). above is what stays in the template over the link to
// the library, in its own letters. A heading is a first line of words alone, with wording under it, that says the section's name or is written in capitals.
export function splitHeading(blocks: readonly TiptapNode[], title: string): { header: string | null; above: TiptapNode[]; body: TiptapNode[] } {
  const at = blocks.findIndex((block) => !isBlankBlock(block));
  const first = blocks[at];
  const line = first && ["paragraph", "heading"].includes(first.type) && first.content?.every((node) => node.type === "text") ? blockText(first).trim() : "";
  const isName = line.toUpperCase() === title.trim().toUpperCase();
  const isCapitals = line === line.toUpperCase() && line !== line.toLowerCase();
  if (line === "" || line.length > MAX_HEADING || line.includes("{{") || !(isName || isCapitals) || blocks.slice(at + 1).every(isBlankBlock)) return { header: null, above: [], body: [...blocks] };
  return { header: line, above: blocks.slice(0, at + 1), body: blocks.slice(at + 1) };
}
