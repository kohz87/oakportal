// Draws a block of lines (one document, one signer, one event) so it does not split across pages when it can avoid it.
import { A4, MARGIN, type Cursor } from "./certificate-cursor";
import { drawLine } from "./draw-line";
import { ensureRoom } from "./ensure-room";
import { wrapLine } from "./wrap-line";

export interface BlockLine {
  text: string;
  size?: number;
  bold?: boolean;
}

// Room kept free for the continuation headings a page break can add: section (12pt) and item (10pt), each with its gap.
const HEADING_ROOM = 17 + 15;

// Draws the block. If it fits on an empty page it moves to a new page whole; otherwise it may break, and the label is
// restated at the top of each further page. `section` starts a new section: its heading stays with this first block.
export function drawBlock(c: Cursor, lines: BlockLine[], label?: string, section?: string): void {
  let height = 0;
  for (const line of lines) {
    const size = line.size ?? 10;
    height += wrapLine(c.fonts, line.text, size, line.bold).length * (size + 5);
  }
  const whole = height <= A4[1] - 2 * MARGIN - HEADING_ROOM;
  // A block too long for any page only needs its first rows beside the heading.
  const first = whole ? height : 3 * 15;
  c.item = undefined;
  if (section) {
    c.section = undefined;
    c.y -= 8;
    ensureRoom(c, 17 + first);
    drawLine(c, section, { bold: true, size: 12 });
    c.section = section;
  } else {
    ensureRoom(c, first);
  }
  if (!whole) c.item = label;
  for (const line of lines) drawLine(c, line.text, { bold: line.bold, size: line.size });
  c.item = undefined;
}
