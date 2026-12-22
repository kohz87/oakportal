import { BorderStyle, Paragraph } from "docx";
import { takePageBreak } from "./take-page-break";
import type { BlockContext } from "./types";

// A horizontal rule: an empty paragraph with a line under it.
export function ruleBlock(ctx: BlockContext): Paragraph {
  return new Paragraph({
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "999999", space: 1 } },
    spacing: { after: 160 },
    keepNext: ctx.keep === "all" || undefined,
    pageBreakBefore: takePageBreak(ctx) || undefined,
  });
}
