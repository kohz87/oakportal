import type { Paragraph, Table } from "docx";
import { isTag, type Element } from "domhandler";
import { blockNodes } from "./block-nodes";
import { keepFor } from "./keep-for";
import { paragraphBlock } from "./paragraph-block";
import { readStyle } from "./read-style";
import type { BlockContext } from "./types";

const MAX_LEVEL = 5;

// A bullet or numbered list. Each numbered list has its own numbering so it counts from its own start,
// and nested lists go one level in.
export function listBlocks(el: Element, ctx: BlockContext): (Paragraph | Table)[] {
  const level = Math.min(MAX_LEVEL, ctx.item ? ctx.item.level + 1 : 0);
  let reference = "ul";
  if (el.name === "ol") {
    const start = Number(el.attribs.start);
    reference = "ol-" + ctx.registry.ordered.length;
    ctx.registry.ordered.push({ reference, start: Number.isInteger(start) && start > 0 ? start : 1 });
  }
  const out: (Paragraph | Table)[] = [];
  const items = el.children.filter((li): li is Element => isTag(li) && li.name === "li");
  for (const li of items) {
    // Only its font and size: a colour set on the item itself has never gone into the Word file.
    const { font, size } = ctx.follows ? readStyle(li).run : {};
    const style = { ...ctx.style, ...(font ? { font } : {}), ...(size ? { size } : {}) };
    const itemCtx: BlockContext = { ...ctx, keep: keepFor(ctx.keep, li === items.at(-1)), style, indentTwips: ctx.listIndentTwips + 540 * (level + 1), item: { reference, level, instance: 1, used: false } };
    const blocks = blockNodes(li.children, itemCtx);
    if (!itemCtx.item?.used) blocks.unshift(paragraphBlock([], itemCtx));
    out.push(...blocks);
  }
  return out;
}
