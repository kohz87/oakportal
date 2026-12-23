import { isBlankBlock } from "@/lib/templates/is-blank-block";
import { OAK_SIGNATURE } from "@/lib/templates/sections/oak-node-schemas";
import type { Block } from "./convert-types";

// Blocks without the blank lines right before a signature block: in Word they made room to sign, which the block has by itself.
export function dropSigningSpace(blocks: readonly Block[]): Block[] {
  const out: Block[] = [];
  for (const block of blocks) {
    if (block.node.type === OAK_SIGNATURE) {
      for (let last = out.at(-1); last && isBlankBlock(last.node) && !last.breakBefore && !last.breakAfter && last.rule === block.rule && last.repeat === block.repeat; last = out.at(-1)) out.pop();
    }
    out.push(block);
  }
  return out;
}
