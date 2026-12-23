import { OAK_SIGNATURE, type SignatureAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { Block, Converter } from "./convert-types";
import { isSpareLine } from "./is-spare-line";

// Blocks without the blank lines right before a signature block: in Word they made room to sign, which the block has by itself. They stay before one that has the place of its line.
export function dropSigningSpace(cx: Pick<Converter, "formats">, blocks: readonly Block[]): Block[] {
  const out: Block[] = [];
  for (const block of blocks) {
    const place = block.node.type === OAK_SIGNATURE ? (block.node.attrs as SignatureAttrs).place : null;
    if (place) {
      // Its line stands where it does in Word, blank lines and all: they are the room to sign, as far as they stand on its page.
      for (let at = out.length - 1; at >= 0 && isSpareLine(cx, out[at]!.node) && !out[at]!.breakAfter && !(out[at + 1] ?? block).breakBefore; at--) {
        const { spacing, mark } = cx.formats.get(out[at]!.node) ?? {};
        place.above = Math.min(60, Math.round(place.above + (mark?.pt ?? 11) * 1.2 + ((spacing?.before ?? 0) + (spacing?.after ?? 0)) / 20));
      }
    } else if (block.node.type === OAK_SIGNATURE) {
      for (let last = out.at(-1); last && isSpareLine(cx, last.node) && !last.breakBefore && !last.breakAfter && last.rule === block.rule && last.repeat === block.repeat; last = out.at(-1)) out.pop();
    }
    out.push(block);
  }
  return out;
}
