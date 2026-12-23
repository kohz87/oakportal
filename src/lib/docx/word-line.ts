import { BorderStyle } from "docx";
import type { DrawnLine } from "@/lib/templates/block-look/block-look-types";

const STYLES = { single: BorderStyle.SINGLE, double: BorderStyle.DOUBLE, dotted: BorderStyle.DOTTED, dashed: BorderStyle.DASHED } as const;

// A drawn line as Word stores it, its width in eighths of a point. No line is said too, so that nothing around it draws one.
export function wordLine(line: DrawnLine | null) {
  return line ? { style: STYLES[line.style], size: line.size * 8, color: "000000" } : { style: BorderStyle.NONE, size: 0, color: "auto" };
}
