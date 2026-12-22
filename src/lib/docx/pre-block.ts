import { Paragraph, TextRun } from "docx";
import type { Element } from "domhandler";
import { textOf } from "./text-of";
import { takePageBreak } from "./take-page-break";
import type { BlockContext } from "./types";

// A preformatted block: monospace text with its line breaks and spaces kept.
export function preBlock(el: Element, ctx: BlockContext): Paragraph {
  const lines = textOf(el).replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n");
  return new Paragraph({
    children: lines.map((line, at) => new TextRun({ text: line, font: "Courier New", break: at === 0 ? undefined : 1 })),
    indent: ctx.indentTwips > 0 ? { left: ctx.indentTwips } : undefined,
    keepLines: ctx.keep !== null || undefined,
    keepNext: ctx.keep === "all" || undefined,
    pageBreakBefore: takePageBreak(ctx) || undefined,
  });
}
