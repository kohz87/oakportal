import { AlignmentType } from "docx";
import type { Element } from "domhandler";
import type { RunStyle } from "./types";

export interface ReadStyle {
  align: (typeof AlignmentType)[keyof typeof AlignmentType] | null;
  run: RunStyle;
}

const ALIGN: Record<string, (typeof AlignmentType)[keyof typeof AlignmentType]> = {
  left: AlignmentType.LEFT,
  center: AlignmentType.CENTER,
  right: AlignmentType.RIGHT,
  justify: AlignmentType.JUSTIFIED,
};

// The text alignment, colour and size an element carries in its style attribute. Anything else is ignored.
export function readStyle(el: Element): ReadStyle {
  const run: { color?: string; size?: number } = {};
  let align: ReadStyle["align"] = null;
  for (const part of (el.attribs.style ?? "").split(";")) {
    const at = part.indexOf(":");
    if (at < 0) continue;
    const key = part.slice(0, at).trim().toLowerCase();
    const value = part.slice(at + 1).trim().toLowerCase();
    if (key === "text-align" && ALIGN[value]) align = ALIGN[value];
    if (key === "color" && /^#[0-9a-f]{3,6}$/.test(value)) {
      run.color = (value.length === 4 ? value.slice(1).replace(/./g, "$&$&") : value.slice(1)).padEnd(6, "0").toUpperCase();
    }
    const size = /^(\d{1,2})(px|pt)$/.exec(value);
    if (key === "font-size" && size) run.size = Math.round(Number(size[1]) * (size[2] === "pt" ? 2 : 1.5));
  }
  return { align, run };
}
