import type { PdfFontSet } from "@/lib/pdf-fonts";
import { wrapLine } from "./wrap-line";

// One cell of a certificate table row. `x` is measured from the left margin; `right` aligns the text to the cell's right edge.
export interface RowCell {
  x: number;
  width: number;
  text: string;
  size?: number;
  bold?: boolean;
  color?: string;
  right?: boolean;
}

// Wraps the cells of one row and measures it: the lines of each cell, the line step, the font size, and the row height.
export function rowHeight(fonts: PdfFontSet, cells: RowCell[], pad = 3): { lines: string[][]; step: number; size: number; height: number } {
  const size = Math.max(0, ...cells.map((cell) => cell.size ?? 9));
  const step = size + 4;
  const lines = cells.map((cell) => (cell.text === "" ? [] : wrapLine(fonts, cell.text, cell.size ?? 9, cell.bold, cell.width)));
  const longest = Math.max(1, ...lines.map((cellLines) => cellLines.length));
  return { lines, step, size, height: longest * step + 2 * pad };
}
