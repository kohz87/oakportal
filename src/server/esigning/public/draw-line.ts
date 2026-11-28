import { rgb } from "pdf-lib";
import { A4, MARGIN, type Cursor } from "./certificate-cursor";
import { ensureRoom } from "./ensure-room";
import { sanitizePdfText } from "./sanitize-pdf-text";

// Draws one line of text, wrapped between words to the page width (a continuation line is indented two more spaces; a
// single word wider than the page, such as a long hash, is cut only as a last resort), and moves the cursor down.
export function drawLine(c: Cursor, text: string, opts: { bold?: boolean; size?: number } = {}): void {
  const size = opts.size ?? 10;
  const clean = sanitizePdfText(text);
  const indent = /^ */.exec(clean)?.[0] ?? "";
  const fits = (s: string) => c.fonts.measure(s, size, opts.bold) <= A4[0] - 2 * MARGIN;
  const rows: string[] = [];
  let row = indent;
  for (let word of clean.trim().split(" ")) {
    const joined = row.trim() ? row + " " + word : row + word;
    if (fits(joined)) {
      row = joined;
      continue;
    }
    if (row.trim()) rows.push(row);
    row = rows.length ? indent + "  " : indent;
    while (!fits(row + word)) {
      let n = word.length - 1;
      while (n > 1 && !fits(row + word.slice(0, n))) n--;
      rows.push(row + word.slice(0, n));
      word = word.slice(n);
      row = indent + "  ";
    }
    row += word;
  }
  rows.push(row);
  for (const r of rows) {
    ensureRoom(c, size + 5);
    c.fonts.draw(c.page, r, { x: MARGIN, y: c.y, size, bold: opts.bold, color: rgb(0.1, 0.1, 0.15) });
    c.y -= size + 5;
  }
}
