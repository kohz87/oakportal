import { ESIGN_COLORS } from "../brand-colors";
import { A4, MARGIN, type Cursor } from "./certificate-cursor";
import { hexRgb } from "./hex-rgb";
import { wrapLine } from "./wrap-line";

// Starts a new page when the next block would run into the bottom margin, and restates there the section (and the block
// label, if a block is breaking) that is still being written, then the column titles of an open table.
export function ensureRoom(c: Cursor, need: number): void {
  if (c.y - need >= MARGIN) return;
  c.page = c.doc.addPage(A4);
  c.y = A4[1] - MARGIN;
  const headings = [
    { text: c.section, size: 12 },
    { text: c.item, size: 10 },
  ];
  for (const heading of headings) {
    if (!heading.text) continue;
    // Drawn here rather than with drawRow, which would call back into ensureRoom.
    for (const row of wrapLine(c.fonts, heading.text + " (continued)", heading.size, true)) {
      c.fonts.draw(c.page, row, { x: MARGIN, y: c.y - heading.size, size: heading.size, bold: true, color: hexRgb(ESIGN_COLORS.ink), baseDirection: "ltr" });
      c.y -= heading.size + 10;
    }
  }
  if (!c.header) return;
  for (const cell of c.header) {
    const size = cell.size ?? 7.5;
    const x = cell.right ? MARGIN + cell.x + cell.width - c.fonts.measure(cell.text, size) : MARGIN + cell.x;
    c.fonts.draw(c.page, cell.text, { x, y: c.y - size, size, color: hexRgb(ESIGN_COLORS.muted), baseDirection: "ltr" });
  }
  c.y -= 14;
}
