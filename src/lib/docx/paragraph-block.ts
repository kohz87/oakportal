import { Paragraph, type HeadingLevel } from "docx";
import { isTag, type ChildNode, type Element } from "domhandler";
import { inlineRuns } from "./inline-runs";
import { lookParagraph } from "./look-paragraph";
import { readStyle } from "./read-style";
import { takePageBreak } from "./take-page-break";
import type { BlockContext } from "./types";

// One Word paragraph from inline content. A list item's first paragraph carries its marker; a trailing line
// break is dropped, as a browser draws no extra line for it. ctx already holds the left margin of the element's own style (block-element.ts).
export function paragraphBlock(nodes: ChildNode[], ctx: BlockContext, opts: { el?: Element; heading?: (typeof HeadingLevel)[keyof typeof HeadingLevel] } = {}): Paragraph {
  const read = opts.el ? readStyle(opts.el) : null;
  const last = nodes[nodes.length - 1];
  const content = last && isTag(last) && last.name === "br" ? nodes.slice(0, -1) : nodes;
  const item = ctx.item && !ctx.item.used ? ctx.item : null;
  if (item) item.used = true;
  // The mark at the end of the paragraph: Word takes the look of a bullet or number from it, and the height of an empty line.
  const { font, size } = { ...ctx.style, ...read?.run };
  const own = read?.look?.kind === "paragraph" ? lookParagraph(read.look.look, ctx.ownLine, ctx.indentTwips) : null;
  return new Paragraph({
    run: ctx.follows && (font || size) ? { font, size } : undefined,
    children: inlineRuns(content, { ...ctx.style, ...read?.run }, ctx),
    heading: opts.heading,
    alignment: read?.align ?? ctx.align ?? undefined,
    numbering: item ? { reference: item.reference, level: item.level, instance: item.instance } : undefined,
    spacing: own?.spacing,
    border: own?.border,
    indent: own && !item && !read?.hangingTwips
      ? own.indent
      : item
      ? ctx.listIndentTwips > 0 ? { left: ctx.indentTwips, hanging: 360 } : undefined
      : ctx.indentTwips > 0 ? { left: ctx.indentTwips, ...(read?.hangingTwips ? { hanging: read.hangingTwips } : {}) } : undefined,
    keepLines: ctx.keep !== null || undefined,
    keepNext: ctx.keep === "all" || undefined,
    pageBreakBefore: takePageBreak(ctx) || undefined,
  });
}
