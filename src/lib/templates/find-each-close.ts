import { blockLine } from "./block-line";
import { EACH_CLOSE_LINE, EACH_OPEN_LINE } from "./placeholder-token";
import type { TiptapNode } from "./tiptap-types";

// Index of the {{/each}} that closes the repeat block opened at 'from', or -1. Nested repeats are skipped.
export function findEachClose(blocks: readonly TiptapNode[], from: number): number {
  let depth = 0;
  for (let j = from + 1; j < blocks.length; j++) {
    const line = blockLine(blocks[j] as TiptapNode);
    if (EACH_OPEN_LINE.test(line)) depth++;
    else if (EACH_CLOSE_LINE.test(line)) {
      if (depth === 0) return j;
      depth--;
    }
  }
  return -1;
}
