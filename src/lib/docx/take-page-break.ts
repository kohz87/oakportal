import type { BlockContext } from "./types";

// True once for the first block after a page break was asked for.
export function takePageBreak(ctx: BlockContext): boolean {
  const pending = ctx.pageBreak.pending;
  ctx.pageBreak.pending = false;
  return pending;
}
