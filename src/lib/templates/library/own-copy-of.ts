import { blockLine } from "@/lib/templates/block-line";
import { readLetter } from "@/lib/templates/letter/read-letter";
import { PARTIAL_LINE } from "@/lib/templates/placeholder-token";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The blocks of a section with the wording of the library in the place of each link to it, so that they are the template's own from then on. A link inside that wording stays one, and so does one to
// a section that is gone.
export function ownCopyOf(blocks: readonly TiptapNode[], words: ReadonlyMap<string, TiptapNode>): TiptapNode[] {
  return blocks.flatMap((block): TiptapNode[] => {
    const wording = words.get(PARTIAL_LINE.exec(blockLine(block))?.[1] ?? "");
    return wording ? (readLetter(wording).content ?? [{ type: "paragraph" }]) : [block];
  });
}
