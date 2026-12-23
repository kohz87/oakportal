import { AlignmentType } from "docx";
import type { Element } from "domhandler";
import type { BlockLook } from "@/lib/templates/block-look/block-look-types";
import { splitLookStyle } from "@/lib/templates/block-look/split-look-style";
import { DOCUMENT_FONTS } from "@/lib/templates/letter/document-fonts";
import { fontKeyOf } from "@/lib/templates/letter/font-key-of";
import type { RunStyle } from "./types";

export interface ReadStyle {
  align: (typeof AlignmentType)[keyof typeof AlignmentType] | null;
  run: RunStyle;
  // The left margin, and how far the first line stands out to the left of it (a clause's number stands there).
  indentTwips: number;
  hangingTwips: number;
  // The spacing and lines a paragraph, table or cell has of its own.
  look: BlockLook | null;
}

const ALIGN: Record<string, (typeof AlignmentType)[keyof typeof AlignmentType]> = {
  left: AlignmentType.LEFT,
  center: AlignmentType.CENTER,
  right: AlignmentType.RIGHT,
  justify: AlignmentType.JUSTIFIED,
};

// The text alignment, colour, font (by the name Word knows), size, left margin and hanging first line, and the look of its own (block-look), an element carries in its style attribute. Anything else is ignored.
export function readStyle(el: Element): ReadStyle {
  const run: { color?: string; size?: number; font?: string } = {};
  let align: ReadStyle["align"] = null;
  let indentTwips = 0;
  let hangingTwips = 0;
  const { look, rest } = splitLookStyle(el.attribs.style ?? "");
  for (const part of rest.split(";")) {
    const at = part.indexOf(":");
    if (at < 0) continue;
    const key = part.slice(0, at).trim().toLowerCase();
    const value = part.slice(at + 1).trim().toLowerCase();
    if (key === "text-align" && ALIGN[value]) align = ALIGN[value];
    if (key === "color" && /^#[0-9a-f]{3,6}$/.test(value)) {
      run.color = (value.length === 4 ? value.slice(1).replace(/./g, "$&$&") : value.slice(1)).padEnd(6, "0").toUpperCase();
    }
    const font = key === "font-family" ? fontKeyOf(value) : null;
    if (font) run.font = DOCUMENT_FONTS[font].label;
    const points = /^(-?)(\d{1,3})pt$/.exec(value);
    if (key === "margin-left" && points && !points[1]) indentTwips = Number(points[2]) * 20;
    if (key === "text-indent" && points?.[1]) hangingTwips = Number(points[2]) * 20;
    const size = /^(\d{1,2}(?:\.5)?)(px|pt)$/.exec(value);
    if (key === "font-size" && size) run.size = Math.round(Number(size[1]) * (size[2] === "pt" ? 2 : 1.5));
  }
  return { align, run, indentTwips, hangingTwips, look };
}
