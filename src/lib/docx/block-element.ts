import type { Paragraph, Table } from "docx";
import type { Element } from "domhandler";
import { blockNodes } from "./block-nodes";
import { headingBlock } from "./heading-block";
import { keepsTogether } from "./keeps-together";
import { listBlocks } from "./list-blocks";
import { pageBreakMode } from "./page-break-mode";
import { paragraphBlock } from "./paragraph-block";
import { preBlock } from "./pre-block";
import { readStyle } from "./read-style";
import { ruleBlock } from "./rule-block";
import { tableBlock } from "./table-block";
import type { BlockContext } from "./types";

// The Word blocks for one block-level element (p, headings, lists, quotes, pre, rules, tables and plain containers). next: the element after it.
export function blockElement(el: Element, outer: BlockContext, next?: Element): (Paragraph | Table)[] {
  const own = readStyle(el);
  const ctx: BlockContext = {
    ...outer,
    indentTwips: outer.indentTwips + own.indentTwips,
    listIndentTwips: outer.listIndentTwips + own.indentTwips,
    keep: outer.keep ?? (keepsTogether(el) ? "group" : null),
  };
  const mode = pageBreakMode(el);
  if (mode === "before") ctx.pageBreak.pending = true;
  let blocks: (Paragraph | Table)[];
  switch (el.name) {
    case "p":
      blocks = [paragraphBlock(el.children, ctx, { el })];
      break;
    case "h1":
    case "h2":
    case "h3":
    case "h4":
      blocks = [headingBlock(el, ctx)];
      break;
    case "ul":
    case "ol":
      blocks = listBlocks(el, ctx);
      break;
    case "blockquote":
      blocks = blockNodes(el.children, { ...ctx, indentTwips: ctx.indentTwips + 360, style: { ...ctx.style, color: "444444" } });
      break;
    case "pre":
      blocks = [preBlock(el, ctx)];
      break;
    case "hr":
      blocks = mode ? [] : [ruleBlock(ctx)];
      break;
    case "table":
      blocks = tableBlock(el, ctx, next);
      break;
    default:
      blocks = blockNodes(el.children, { ...ctx, align: own.align ?? ctx.align, style: { ...ctx.style, ...own.run } });
  }
  if (mode === "after") ctx.pageBreak.pending = true;
  return blocks;
}
