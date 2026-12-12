import { rgb } from "pdf-lib";
import { MARGIN, type Cursor } from "./certificate-cursor";
import { ensureRoom } from "./ensure-room";
import { wrapLine } from "./wrap-line";

// Draws one line of text, wrapped to the page width by wrapLine, and moves the cursor down. The line reads left to right even
// when it holds a right-to-left name.
export function drawLine(c: Cursor, text: string, opts: { bold?: boolean; size?: number } = {}): void {
  const size = opts.size ?? 10;
  for (const row of wrapLine(c.fonts, text, size, opts.bold)) {
    ensureRoom(c, size + 5);
    c.fonts.draw(c.page, row, { x: MARGIN, y: c.y, size, bold: opts.bold, color: rgb(0.1, 0.1, 0.15), baseDirection: "ltr" });
    c.y -= size + 5;
  }
}
