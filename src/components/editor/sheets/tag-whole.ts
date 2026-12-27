import type { TiptapNode } from "@/lib/templates/tiptap-types";

// Blocks that the editor shows as one piece at this place (wording of the library), each block of words in them marked with it.
export function tagWhole(blocks: readonly TiptapNode[], at: number): TiptapNode[] {
  return blocks.map((block) => {
    const holdsBlocks = block.content?.some((child) => child.type !== "text" && child.content !== undefined);
    return holdsBlocks ? { ...block, content: tagWhole(block.content!, at) } : { ...block, at };
  });
}
