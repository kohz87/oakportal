import { blockLine } from "@/lib/templates/block-line";
import { findEachClose } from "@/lib/templates/find-each-close";
import { EACH_OPEN_LINE, PARTIAL_LINE } from "@/lib/templates/placeholder-token";
import type { PartialMap } from "@/lib/templates/render-types";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { isSectionNode } from "./is-section-node";

export type PrintedBlock = {
  node: TiptapNode;
  // The repeat items that have a value where this block stands: {{officer.name}} is no question inside "each officers as officer".
  aliases: ReadonlySet<string>;
};

// The blocks a document made from these can print, standard clauses included, without filling anything in. It takes the same turns as
// expandBlocks: a clause gives way to its text (none when it is missing or includes itself), a section to its blocks, and a repeat is
// listed once, its opening line first, whatever the list holds.
export function listPrintedBlocks(
  blocks: readonly TiptapNode[],
  partials: PartialMap,
  aliases: ReadonlySet<string> = new Set(),
  stack: readonly string[] = [],
): PrintedBlock[] {
  const out: PrintedBlock[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const node = blocks[i] as TiptapNode;
    const line = blockLine(node);
    const clause = PARTIAL_LINE.exec(line)?.[1];
    const each = EACH_OPEN_LINE.exec(line);
    if (isSectionNode(node)) out.push(...listPrintedBlocks(node.content ?? [], partials, aliases, stack));
    else if (clause !== undefined) {
      if (!stack.includes(clause)) out.push(...listPrintedBlocks(partials.get(clause)?.content ?? [], partials, aliases, [...stack, clause]));
    } else if (each) {
      const close = findEachClose(blocks, i);
      if (close < 0) continue;
      out.push({ node, aliases }, ...listPrintedBlocks(blocks.slice(i + 1, close), partials, new Set([...aliases, each[2] ?? ""]), stack));
      i = close;
    } else out.push({ node, aliases });
  }
  return out;
}
