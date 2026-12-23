import { OAK_SIGNATURE } from "@/lib/templates/sections/oak-node-schemas";
import type { Block, Converter } from "./convert-types";
import { isSpareLine } from "./is-spare-line";

// Blocks without the blank lines right before a signature block: in Word they made room to sign, which the block has by itself.
export function dropSigningSpace(cx: Pick<Converter, "formats">, blocks: readonly Block[]): Block[] {
  const out: Block[] = [];
  for (const block of blocks) {
    if (block.node.type === OAK_SIGNATURE) {
      for (let last = out.at(-1); last && isSpareLine(cx, last.node) && !last.breakBefore && !last.breakAfter && last.rule === block.rule && last.repeat === block.repeat; last = out.at(-1)) out.pop();
    }
    out.push(block);
  }
  return out;
}
