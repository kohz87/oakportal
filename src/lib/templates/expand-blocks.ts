import { blockLine } from "./block-line";
import { isSectionNode } from "./sections/is-section-node";
import { EACH_OPEN_LINE, PARTIAL_LINE } from "./placeholder-token";
import { expandPartial } from "./expand-partial";
import { expandRepeat } from "./expand-repeat";
import { findEachClose } from "./find-each-close";
import { nameStrayLinks } from "./gone/name-stray-links";
import { noticeBlock } from "./notice-block";
import type { ExpandedBlock, RenderContext, TemplateScope } from "./render-types";
import type { TiptapNode } from "./tiptap-types";

// Expands partial references and repeat blocks into the blocks that will be rendered.
// A section gives way to its own blocks, expanded on their own: a repeat never reaches past its section.
// Each block keeps the scope it must be rendered in (the current repeat item, if any).
export function expandBlocks(
  blocks: readonly TiptapNode[],
  scope: TemplateScope,
  ctx: RenderContext,
  stack: readonly string[] = [],
): ExpandedBlock[] {
  const out: ExpandedBlock[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i] as TiptapNode;
    const line = blockLine(block);
    const partialMatch = PARTIAL_LINE.exec(line);
    const eachMatch = EACH_OPEN_LINE.exec(line);
    if (isSectionNode(block)) {
      out.push(...expandBlocks(block.content ?? [], scope, ctx, stack));
    } else if (partialMatch) {
      out.push(...expandPartial(partialMatch[1] ?? "", scope, ctx, stack));
    } else if (eachMatch) {
      const close = findEachClose(blocks, i);
      if (close < 0) {
        out.push({ node: noticeBlock("[unclosed repeat block: " + (eachMatch[1] ?? "") + "]"), scope });
        continue;
      }
      out.push(...expandRepeat(blocks.slice(i + 1, close), eachMatch[1] ?? "", eachMatch[2] ?? "", scope, ctx, stack));
      i = close;
    } else {
      out.push({ node: nameStrayLinks(block), scope });
    }
  }
  return out;
}
