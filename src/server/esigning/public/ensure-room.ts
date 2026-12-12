import { rgb } from "pdf-lib";
import { A4, MARGIN, type Cursor } from "./certificate-cursor";
import { wrapLine } from "./wrap-line";

// Starts a new page when the next block would run into the bottom margin, and restates there the section (and the block
// label, if a block is breaking) that is still being written.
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
    // Drawn here rather than with drawLine, which would call back into ensureRoom.
    for (const row of wrapLine(c.fonts, heading.text + " (continued)", heading.size, true)) {
      c.fonts.draw(c.page, row, { x: MARGIN, y: c.y, size: heading.size, bold: true, color: rgb(0.1, 0.1, 0.15), baseDirection: "ltr" });
      c.y -= heading.size + 5;
    }
  }
}
