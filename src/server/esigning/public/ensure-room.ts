import { A4, MARGIN, type Cursor } from "./certificate-cursor";

// Starts a new page when the next block would run into the bottom margin.
export function ensureRoom(c: Cursor, need: number): void {
  if (c.y - need >= MARGIN) return;
  c.page = c.doc.addPage(A4);
  c.y = A4[1] - MARGIN;
}
