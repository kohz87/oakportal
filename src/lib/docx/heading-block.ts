import { HeadingLevel, type Paragraph } from "docx";
import type { Element } from "domhandler";
import { paragraphBlock } from "./paragraph-block";
import type { BlockContext } from "./types";

const LEVELS = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4];

// An h1 to h4 as a Word heading paragraph.
export function headingBlock(el: Element, ctx: BlockContext): Paragraph {
  const level = Math.min(4, Math.max(1, Number(el.name.slice(1)) || 1));
  return paragraphBlock(el.children, ctx, { el, heading: LEVELS[level - 1] });
}
