import { rgb } from "pdf-lib";
import { MARGIN, WRAP, type Cursor } from "./certificate-cursor";
import { ensureRoom } from "./ensure-room";
import { sanitizePdfText } from "./sanitize-pdf-text";

// Draws one line of text (wrapped at WRAP characters) and moves the cursor down.
export function drawLine(c: Cursor, text: string, opts: { bold?: boolean; size?: number } = {}): void {
  const size = opts.size ?? 10;
  const font = opts.bold ? c.bold : c.font;
  const clean = sanitizePdfText(text);
  for (let i = 0; i < clean.length || i === 0; i += WRAP) {
    ensureRoom(c, size + 5);
    c.page.drawText(clean.slice(i, i + WRAP), { x: MARGIN, y: c.y, size, font, color: rgb(0.1, 0.1, 0.15) });
    c.y -= size + 5;
    if (clean.length === 0) break;
  }
}
