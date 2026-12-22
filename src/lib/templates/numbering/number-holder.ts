import { blockLine } from "@/lib/templates/block-line";
import { blockText } from "@/lib/templates/block-text";
import { isBlankBlock } from "@/lib/templates/is-blank-block";
import { EACH_CLOSE_LINE, EACH_OPEN_LINE } from "@/lib/templates/placeholder-token";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// The block that shows a section's number: its first heading, else its first paragraph with text. The lines that open and close a repeat are
// never printed, so they never hold it.
export function numberHolder(blocks: readonly TiptapNode[]): TiptapNode | undefined {
  const heading = blocks.find((block) => block.type === "heading" && blockText(block).trim() !== "");
  if (heading) return heading;
  return blocks.find((block) => {
    const line = blockLine(block);
    return block.type === "paragraph" && !isBlankBlock(block) && !EACH_OPEN_LINE.test(line) && !EACH_CLOSE_LINE.test(line);
  });
}
