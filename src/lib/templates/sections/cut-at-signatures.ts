import { blockLine } from "@/lib/templates/block-line";
import { isBlankBlock } from "@/lib/templates/is-blank-block";
import { EACH_CLOSE_LINE, EACH_OPEN_LINE } from "@/lib/templates/placeholder-token";
import { holdsSignPlace } from "@/lib/templates/signatures/holds-sign-place";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// A line that only introduces the signatures under it: "Signed", "Signed by the directors:", "Dated this 26 December 2026". A sentence that ends is none.
const INTRO = /^(signed|signatures?|dated)\b[^.]{0,60}$/i;

// Where the signatures of a text without sections start, by the number of its block, with the heading or line that introduces them; never inside a repeat ({{#each}}), which must stay whole. Null when
// nobody signs in it, or nothing stands above.
export function cutAtSignatures(blocks: readonly TiptapNode[]): number | null {
  let depth = 0;
  let start = 0;
  for (const [at, block] of blocks.entries()) {
    if (depth === 0) start = at;
    if (holdsSignPlace(block)) {
      const above = blocks.slice(0, start);
      const cut = above.findLastIndex((one) => !isBlankBlock(one) && one.type !== "heading" && !INTRO.test(blockLine(one))) + 1;
      const intro = cut + above.slice(cut).findIndex((one) => !isBlankBlock(one));
      return above.every(isBlankBlock) ? null : cut > 0 && intro >= cut ? intro : start;
    }
    const line = blockLine(block);
    if (EACH_OPEN_LINE.test(line)) depth += 1;
    else if (EACH_CLOSE_LINE.test(line)) depth = Math.max(0, depth - 1);
  }
  return null;
}
